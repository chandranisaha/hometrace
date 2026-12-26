"""Practice stories for tuning the scoring, made by the computer. Not evidence that it works.

    python eval/practice.py [--count 60] [--seed 1]

Each one picks a real town or village, a station 20 to 150 km away with its name garbled, a
journey time, and up to three landmarks near the home. Some also name a landmark that may not
be on the map, and a third name the home itself. The final test uses stories from people.
"""
import argparse
import random
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

from names import to_english  # noqa: E402
from score import Search, display_names, distance_km  # noqa: E402

SWAPS = [("kh", "k"), ("bh", "b"), ("dh", "d"), ("u", "o"), ("a", "e"), ("i", "e"), ("r", "l"),
         ("n", "m"), ("v", "b"), ("p", "b"), ("g", "k"), ("t", "d"), ("s", "j")]


def garble(name, rng):
    name = to_english(name).lower().replace(" junction", "").replace(" station", "")
    for right, wrong in rng.sample(SWAPS, 3):
        name = name.replace(right, wrong, 1)
    if len(name) > 7 and rng.random() < 0.5:
        lost = rng.randrange(2, len(name) - 2)
        name = name[:lost] + name[lost + 1:]
    return name


def story(search, home, rng, name_home):
    places, stations = search.places, search.stations
    km = distance_km(places.lat[home], places.lon[home], stations.lat, stations.lon)
    station = rng.choice(np.flatnonzero((km > 20) & (km < 150)).tolist())
    hours = max(0.5, round(km[station] / rng.uniform(20, 60) * 2) / 2)
    clues = [{"type": "name", "role": "other_place", "kind": "station",
              "value": garble(display_names(stations.raw_names[station])[0], rng)},
             {"type": "travel", "mode": "train", "hours": hours, "from_clue": "c0"}]
    near = [kind for kind, km in search.near.items() if km[home] <= 4]
    seen = rng.sample(near, min(3, len(near)))
    if rng.random() < 0.4:
        seen.append(rng.choice(list(search.near)))
    clues += [{"type": "landmark", "value": kind} for kind in dict.fromkeys(seen)]
    if name_home:
        clues.append({"type": "name", "role": "home", "kind": "unknown", "certainty": "unsure",
                      "value": garble(display_names(places.raw_names[home])[0], rng)})
    return [{"id": f"c{i}", "certainty": "sure", **clue} for i, clue in enumerate(clues)]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=60)
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()
    rng, search = random.Random(args.seed), Search()
    kinds = {"towns": np.flatnonzero(np.isin(search.places.kind, ("city", "town"))).tolist(),
             "villages": np.flatnonzero(search.places.kind == "village").tolist()}
    for label, homes in kinds.items():
        ranks = []
        for n in range(args.count // 2):
            home = rng.choice(homes)
            results = search.search(story(search, home, rng, name_home=n % 3 == 0))["results"]
            lat, lon = search.places.lat[home], search.places.lon[home]
            ranks.append(next((i for i, r in enumerate(results, start=1)
                               if distance_km(lat, lon, r["lat"], r["lon"]) <= 10), None))
        found = [r for r in ranks if r]
        print(f"{label}: first {ranks.count(1)}, top ten {len(found)}, of {len(ranks)}")


if __name__ == "__main__":
    main()
