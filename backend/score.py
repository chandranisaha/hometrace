"""Score every place against the clues and explain the result.

Rules and starting numbers: PROJECT.md, section 9.
"""
import gzip
import json
import math
from pathlib import Path

import numpy as np

from names import NameIndex, clean, has_hindi, to_english

DATA = Path(__file__).parent.parent / "data" / "places.json.gz"

NAME_POINTS = 40
MIN_SIMILARITY = 0.5
BEST_MATCHES = 20
LANDMARK_POINTS, LANDMARK_CAP = 15, 45
LANDMARK_FULL_KM, LANDMARK_ZERO_KM = 2, 10
STATE_MATCH, STATE_CONFLICT = 10, -20
UNSURE = 0.5

SPEEDS = {"train": (20, 60), "bus": (15, 40), "walk": (2, 5), "unknown": (15, 60)}  # km per hour
SLACK_KM = 2            # a place is a point on the map, not its real outline
NO_TRAVEL_KM = (30, 150)  # with no journey time: best up to 30 km, nothing from 150 km
NO_TRAVEL = 0.5         # and only half the points, because people also name places far away
SAME_PLACE_KM = 3       # "another place" cannot be the home itself
SPACING_KM = 3          # ten results should not be ten corners of one town

SUGGESTED_FIRST, SUGGESTED_LAST = 40, 15  # points for the AI's first and tenth idea
SUGGESTED_SIMILARITY = 0.95  # its spelling has to be nearly the one on the map

OTHER_NAME = 0.5        # an idea that sounds nothing like the home name they remember

OTHER_KIND = 0.85       # "a town called X" also matches villages, but less strongly
HOME_STATION_KM = 5     # "our station was X" points to places this close to it
RESULTS = 10
SUGGESTION = "suggestion"  # the clue_id on evidence that comes from the AI's own ideas
KIND_ORDER = {"city": 0, "town": 1, "village": 2, "suburb": 3, "neighbourhood": 4, "hamlet": 5}
HEARD_KINDS = {"town": ("city", "town"), "village": ("village", "hamlet"),
               "neighbourhood": ("suburb", "neighbourhood")}
LANDMARK_WORDS = {"water_tower": "water tower", "police": "police station",
                  "station": "railway station"}
STATES = {"mp": "madhya pradesh", "mh": "maharashtra"}


def distance_km(lat, lon, lats, lons):
    lat, lon, lats, lons = (np.radians(x) for x in (lat, lon, lats, lons))
    a = (np.sin((lats - lat) / 2) ** 2
         + np.cos(lat) * np.cos(lats) * np.sin((lons - lon) / 2) ** 2)
    return 2 * 6371 * np.arcsin(np.sqrt(np.clip(a, 0, 1)))


def show_km(km):
    return "less than 1 km" if km < 1 else f"{km:.0f} km"


def travel_range(clue):
    slow, fast = SPEEDS.get(clue.get("mode") or "unknown", SPEEDS["unknown"])
    hours = clue["hours"]
    return max(0, slow * hours - SLACK_KM), fast * hours + SLACK_KM


def travel_fit(km, low, high):
    """1 inside the range, fading to 0 at half the low end and twice the high end."""
    fit = np.where(km > high, (2 * high - km) / high, 1.0)
    if low > 0:
        fit = np.where(km < low, (km - low / 2) / (low / 2), fit)
    return np.clip(fit, 0, 1)


def nearby_fit(km):
    full, zero = NO_TRAVEL_KM
    fit = np.clip((zero - km) / (zero - full), 0, 1)
    return np.where(km < SAME_PLACE_KM, 0, fit)


def name_fit(similarity):
    """0 at the weakest similarity we accept, 1 for a perfect match."""
    return np.clip((similarity - MIN_SIMILARITY) / (1 - MIN_SIMILARITY), 0, 1)


def weight(clue):
    return UNSURE if clue.get("certainty") == "unsure" else 1.0


def display_names(names):
    """English name and local-script name for a card."""
    english = [names.get(k) for k in ("name:en", "name") if names.get(k)]
    english = next((n for n in english if not has_hindi(n)), None)
    local = [names.get(k) for k in ("name:hi", "name:mr", "name") if names.get(k)]
    local = next((n for n in local if has_hindi(n)), "")
    return english or to_english(next(iter(names.values()))).title(), local


def split_names(names):
    found = [part.strip() for value in names.values() for part in value.split(";")]
    return list(dict.fromkeys(part for part in found if part))


class Table:
    """Places or stations, with their names ready for matching."""

    def __init__(self, raw):
        self.id, self.kind, self.state = raw["id"], np.array(raw["kind"]), np.array(raw["state"])
        self.lat, self.lon = np.array(raw["lat"]), np.array(raw["lon"])
        self.raw_names = raw["names"]
        self.names = NameIndex([split_names(n) for n in raw["names"]])

    def label(self, i):
        name = display_names(self.raw_names[i])[0]
        if self.kind[i] == "station" and "station" not in name.lower():
            name += " station"
        return name


class Search:
    def __init__(self, path=DATA):
        with gzip.open(path, "rt", encoding="utf-8") as f:
            raw = json.load(f)
        self.places, self.stations = Table(raw["places"]), Table(raw["stations"])
        self.count = len(self.places.id)
        self.near = {kind: np.array(km, dtype=float) for kind, km in raw["near_km"].items()}
        self.rarity = {kind: self._rarity(km) for kind, km in self.near.items()}
        self.kind_order = np.array([KIND_ORDER[k] for k in self.places.kind])

    def _rarity(self, km):
        have = max(1, np.count_nonzero(km <= LANDMARK_ZERO_KM))
        return math.log(self.count / have) / math.log(self.count)

    # Each clue method returns points for every place and a function that explains one place.

    def _home_station(self, clue):
        """The home is near a station with this name."""
        similarity = self.stations.names.similarity(clue["value"])
        best, nearest = np.zeros(self.count), np.full(self.count, -1)
        for row in np.argsort(-similarity, kind="stable")[:BEST_MATCHES]:
            km = distance_km(self.stations.lat[row], self.stations.lon[row],
                             self.places.lat, self.places.lon)
            better = (km <= HOME_STATION_KM) & (similarity[row] > np.maximum(best, MIN_SIMILARITY))
            best[better], nearest[better] = similarity[row], row

        def explain(i, shown):
            if nearest[i] < 0:
                return "unknown", (f"No station that sounds like \"{clue['value']}\" is on the map "
                                   f"within {HOME_STATION_KM} km.")
            return "match", f"{self.stations.label(nearest[i])} sounds like \"{clue['value']}\""

        return NAME_POINTS * name_fit(best) * weight(clue), explain

    def _home_name(self, clue):
        if clue.get("kind") == "station":
            return self._home_station(clue)
        similarity = self.places.names.similarity(clue["value"])
        if clue.get("kind") in HEARD_KINDS:
            same_kind = np.isin(self.places.kind, HEARD_KINDS[clue["kind"]])
            similarity = np.where(same_kind, similarity, OTHER_KIND * similarity)
        points = NAME_POINTS * name_fit(similarity) * weight(clue)

        def explain(i, shown):
            if similarity[i] < MIN_SIMILARITY:
                return "unknown", (f"No name on the map here sounds like \"{clue['value']}\". "
                                   "It may have another local name.")
            name = to_english(self.places.names.best_name(clue["value"], i))
            return "match", f"{name} sounds like \"{clue['value']}\""

        return points, explain

    def _anchors(self, clue):
        """The places that the heard name could be: (table, row, similarity)."""
        kind = clue.get("kind") or "unknown"
        town = np.isin(self.places.kind, ("city", "town"))
        groups = {
            "station": [(self.stations, None)],
            "town": [(self.places, town)],
            "village": [(self.places, np.isin(self.places.kind, ("town", "village", "hamlet")))],
            "neighbourhood": [(self.places, np.isin(self.places.kind, ("suburb", "neighbourhood")))],
        }.get(kind, [(self.stations, None), (self.places, town), (self.places, ~town)])
        found = []
        for table, allowed in groups:
            similarity = table.names.similarity(clue["value"])
            if allowed is not None:
                similarity = np.where(allowed, similarity, 0)
            best = np.argsort(-similarity, kind="stable")[:BEST_MATCHES]
            found += [(table, int(i), float(similarity[i])) for i in best
                      if similarity[i] >= MIN_SIMILARITY]
        return found

    def _other_place(self, clue, travels):
        anchors = self._anchors(clue)
        best = np.zeros(self.count)
        chosen, km_to = np.full(self.count, -1), np.zeros(self.count)
        for a, (table, row, similarity) in enumerate(anchors):
            km = distance_km(table.lat[row], table.lon[row], self.places.lat, self.places.lon)
            fit = NO_TRAVEL * nearby_fit(km)
            if travels:
                # An unsure travel clue counts half; the rest is what we would do without it.
                fit = np.min([weight(t) * travel_fit(km, *travel_range(t))
                              + (1 - weight(t)) * fit for t in travels], axis=0)
            value = name_fit(similarity) * fit
            better = value > best
            best[better], chosen[better], km_to[better] = value[better], a, km[better]
        points = NAME_POINTS * best * weight(clue)

        def explain(i, shown):
            if chosen[i] < 0:
                return "unknown", (f"No place that sounds like \"{clue['value']}\" is on the map "
                                   "at a distance that fits.")
            table, row, _ = anchors[chosen[i]]
            return "match", (f"{table.label(row)} sounds like \"{clue['value']}\" "
                             f"and is {show_km(km_to[i])} away")

        def explain_travel(travel):
            def explain_one(i, shown):
                if chosen[i] < 0:
                    return "unknown", (f"Could not check the journey, because no place like "
                                       f"\"{clue['value']}\" fits.")
                low, high = travel_range(travel)
                km = km_to[i]
                mode = travel.get("mode") or "unknown"
                trip = f"{travel['hours']:g} hour{'s' if travel['hours'] != 1 else ''}"
                trip += "" if mode == "unknown" else f" by {mode}"
                name = table_name(i)
                if low <= km <= high:
                    return "match", f"{show_km(km)} fits about {trip}. Counted in the {name} score."
                size = "short" if km < low else "far"
                if travel_fit(km, low, high) >= 0.5:
                    return "match", (f"{show_km(km)} is a little {size} for {trip}, but possible. "
                                     f"Counted in the {name} score.")
                return "conflict", f"{show_km(km)} to {name} is too {size} for about {trip}"
            return explain_one

        def table_name(i):
            table, row, _ = anchors[chosen[i]]
            return table.label(row)

        return points, explain, explain_travel

    def _landmark(self, clue):
        kind = clue["value"]
        km = self.near[kind]
        fade = np.clip((LANDMARK_ZERO_KM - km) / (LANDMARK_ZERO_KM - LANDMARK_FULL_KM), 0, 1)
        points = LANDMARK_POINTS * np.nan_to_num(fade) * self.rarity[kind] * weight(clue)
        word = LANDMARK_WORDS.get(kind, kind)

        def explain(i, shown):
            if not km[i] < LANDMARK_ZERO_KM:
                return "unknown", (f"No {word} on the map within {LANDMARK_ZERO_KM} km. "
                                   "The map may be incomplete.")
            text = f"{word.capitalize()} {show_km(km[i])} away"
            return "match", text if shown else f"{text}. Too common or too far to add points."

        return points, explain

    def _region(self, clue):
        wanted = to_english(clue["value"]).strip().lower()
        wanted = STATES.get(wanted, wanted)
        same = np.char.lower(self.places.state) == wanted
        points = np.where(same, STATE_MATCH, STATE_CONFLICT) * weight(clue)

        def explain(i, shown):
            state = self.places.state[i]
            return ("match", f"In {state}") if same[i] else ("conflict", f"In {state}, not {clue['value']}")

        return points, explain

    def _score(self, clues):
        """Whole points per clue and place, plus exact totals for breaking ties."""
        names = {c["id"]: c for c in clues if c["type"] == "name" and c.get("role") == "other_place"}
        travels = {}
        for c in clues:
            if c["type"] == "travel" and c.get("from_clue") in names and (c.get("hours") or 0) > 0:
                travels.setdefault(c["from_clue"], []).append(c)

        points, explain, home, landmarks = {}, {}, [], []
        nothing = np.zeros(self.count)
        for c in clues:
            key = c["id"]
            if c["type"] == "name" and key in names:
                points[key], explain[key], for_travel = self._other_place(c, travels.get(key, []))
                for t in travels.get(key, []):
                    points[t["id"]], explain[t["id"]] = nothing, for_travel(t)
            elif c["type"] == "name":
                points[key], explain[key] = self._home_name(c)
                home.append(key)
            elif c["type"] == "landmark":
                points[key], explain[key] = self._landmark(c)
                landmarks.append(key)
            elif c["type"] == "region":
                points[key], explain[key] = self._region(c)
            elif c["type"] == "travel" and key not in points and not any(
                    c in linked for linked in travels.values()):
                points[key] = nothing
                explain[key] = lambda i, shown: (
                    "unknown", "Not used: we need both a journey time and the place it was to or from.")

        for keys, cap in ((home, NAME_POINTS), (landmarks, LANDMARK_CAP)):
            if len(keys) > 1:
                total = sum(points[k] for k in keys)
                shrink = np.minimum(1, cap / np.maximum(total, 1e-9))
                for k in keys:
                    points[k] = points[k] * shrink
        exact = sum(points.values(), nothing)
        return {k: np.rint(p).astype(int) for k, p in points.items()}, explain, exact

    def _find_suggestions(self, suggestions, exact, clues):
        """Where the AI's ideas are on the map: {row: points}. Ideas we cannot find are dropped.

        So are ideas that only repeat a name from the story, because its clue already scores that.
        """
        said = {clean(c["value"]) for c in clues if c["type"] == "name"}
        # A neighbourhood or station name says nothing about what the town is called.
        homes = [c["value"] for c in clues if c["type"] == "name" and c.get("role") == "home"
                 and c.get("kind") not in ("neighbourhood", "station")]
        trust = np.ones(self.count)
        if homes:
            alike = np.max([name_fit(self.places.names.similarity(h)) for h in homes], axis=0)
            trust = OTHER_NAME + (1 - OTHER_NAME) * alike
        found = {}
        for order, idea in enumerate(suggestions[:RESULTS]):
            if clean(idea["name"]) in said:
                continue
            similarity = self.places.names.similarity(idea["name"])
            # The AI knows the usual spelling, so its "Mhow" is not our "Mau".
            similarity = similarity + self.places.names.spelled(idea["name"])
            if idea.get("state"):
                similarity = np.where(self.places.state == idea["state"], similarity, 0)
            if similarity.max() < SUGGESTED_SIMILARITY:
                continue
            # Of several places with this name, take a town first, then the one the clues like best.
            same = np.flatnonzero(similarity >= similarity.max() - 0.02)
            size = np.minimum(self.kind_order[same], KIND_ORDER["village"])
            row = int(same[np.lexsort((-exact[same], size))[0]])
            step = (SUGGESTED_FIRST - SUGGESTED_LAST) / (RESULTS - 1)
            found.setdefault(row, round((SUGGESTED_FIRST - step * order) * trust[row]))
        return found

    def search(self, clues, rejected=(), suggestions=()):
        points, explain, exact = self._score(clues)
        ideas = self._find_suggestions(suggestions, exact, clues)
        if ideas:
            bonus = np.zeros(self.count, dtype=int)
            bonus[list(ideas)] = list(ideas.values())
            points[SUGGESTION], exact = bonus, exact + bonus
        score = np.maximum(0, sum(points.values(), np.zeros(self.count, dtype=int)))
        rejected = set(rejected)
        allowed = np.array([place not in rejected for place in self.places.id])
        reply = {"considered": int(allowed.sum()), "results": []}
        if not any(p.any() for p in points.values()):
            return reply  # nothing searchable, so any ten places would be random

        p = self.places
        picked = []
        # On equal scores, bigger places come first.
        for i in np.lexsort((-exact, self.kind_order, -score)):
            if len(picked) == RESULTS:
                break
            if not allowed[i]:
                continue
            if picked and distance_km(p.lat[i], p.lon[i], p.lat[picked],
                                      p.lon[picked]).min() < SPACING_KM:
                continue
            picked.append(int(i))

        for i in picked:
            name, local = display_names(p.raw_names[i])
            evidence = []
            if i in ideas:
                supported = any(points[c["id"]][i] > 0 for c in clues if c["id"] in points)
                evidence.append({"clue_id": SUGGESTION, "status": "match", "points": ideas[i],
                                 "detail": "The AI suggested this place from the whole story." if supported
                                 else "Only the AI suggested this place. No clue on the map supports it yet."})
            for c in clues:
                if c["id"] in points:
                    got = int(points[c["id"]][i])
                    status, detail = explain[c["id"]](i, got)
                    evidence.append({"clue_id": c["id"], "status": status, "points": got,
                                     "detail": detail})
            reply["results"].append({
                "place_id": p.id[i], "name": name, "name_local": local, "kind": str(p.kind[i]),
                "state": str(p.state[i]), "lat": float(p.lat[i]), "lon": float(p.lon[i]),
                "score": int(score[i]), "evidence": evidence})
        return reply
