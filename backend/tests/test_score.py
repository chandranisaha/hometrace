"""One practice story per clue type, on a tiny hand-made map."""
import gzip
import json

import pytest

from score import LANDMARK_CAP, NAME_POINTS, SUGGESTED_FIRST, Search, travel_fit, travel_range

PLACES = [  # id, kind, state, lat, lon, names, km to dam, km to temple
    ("n1", "town", "Madhya Pradesh", 21.82, 76.35, {"name": "Khandwa", "name:hi": "खंडवा"}, 40, 1),
    ("n2", "town", "Madhya Pradesh", 21.31, 76.23, {"name": "Burhanpur"}, 1, 1),
    ("n3", "city", "Maharashtra", 18.52, 73.86, {"name": "Pune", "old_name": "Poona"}, 6, 1),
    ("n4", "village", "Maharashtra", 19.90, 75.30, {"name": "Tarwadi"}, 50, 1),
    ("n5", "suburb", "Madhya Pradesh", 21.83, 76.355, {"name": "Ganesh Talai"}, 40, 1),
]
STATIONS = [("n9", "station", "Madhya Pradesh", 21.31, 76.21, {"name": "Burhanpur"})]


@pytest.fixture(scope="module")
def search(tmp_path_factory):
    def table(rows):
        keys = ("id", "kind", "state", "lat", "lon", "names")
        return {k: [r[i] for r in rows] for i, k in enumerate(keys)}

    path = tmp_path_factory.mktemp("data") / "places.json.gz"
    near = {"dam": [p[6] for p in PLACES], "temple": [p[7] for p in PLACES],
            "chimney": [None] * len(PLACES)}
    with gzip.open(path, "wt", encoding="utf-8") as f:
        json.dump({"places": table(PLACES), "stations": table(STATIONS), "near_km": near}, f)
    return Search(path)


def clue(id, type, **rest):
    return {"id": id, "type": type, "certainty": "sure", **rest}


STATION = clue("c1", "name", value="Berampur", role="other_place", kind="station")
TRAIN = clue("c2", "travel", mode="train", hours=2, from_clue="c1")


def result(reply, name):
    return next(r for r in reply["results"] if r["name"] == name)


def proof(reply, name, clue_id):
    return next(e for e in result(reply, name)["evidence"] if e["clue_id"] == clue_id)


def test_other_place_is_not_home(search):
    reply = search.search([STATION, TRAIN])
    assert reply["results"][0]["name"] == "Khandwa"
    assert proof(reply, "Khandwa", "c1")["detail"] == \
        'Burhanpur station sounds like "Berampur" and is 59 km away'
    assert proof(reply, "Khandwa", "c2")["status"] == "match"
    assert proof(reply, "Pune", "c2")["status"] == "unknown"


def test_journey_too_short_is_a_conflict(search):
    reply = search.search([STATION, {**TRAIN, "hours": 5}], ["n5"])
    assert proof(reply, "Khandwa", "c2")["status"] == "conflict"


def test_home_name_uses_old_names(search):
    reply = search.search([clue("a", "name", value="Poona", role="home", kind="town")])
    assert reply["results"][0]["name"] == "Pune"
    assert proof(reply, "Pune", "a")["points"] == NAME_POINTS
    assert "Poona sounds like" in proof(reply, "Pune", "a")["detail"]


def test_a_home_name_is_not_cut_for_its_kind_or_for_being_unsure(search):
    def points(kind, certainty="sure"):
        reply = search.search([clue("a", "name", value="Tarwadi", role="home", kind=kind,
                                    certainty=certainty)])
        return proof(reply, "Tarwadi", "a")["points"]
    assert points("village") == points("town") == points("village", "unsure") == 40


def test_home_station(search):
    reply = search.search([clue("a", "name", value="Berampur", role="home", kind="station")])
    assert reply["results"][0]["name"] == "Burhanpur"
    assert proof(reply, "Burhanpur", "a")["detail"] == 'Burhanpur station sounds like "Berampur"'
    assert proof(reply, "Pune", "a")["status"] == "unknown"


def test_landmark_and_missing_map_data(search):
    reply = search.search([clue("a", "landmark", value="dam")])
    assert reply["results"][0]["name"] == "Burhanpur"
    assert 0 < proof(reply, "Pune", "a")["points"] < proof(reply, "Burhanpur", "a")["points"]
    missing = proof(reply, "Tarwadi", "a")
    assert (missing["status"], missing["points"]) == ("unknown", 0)


def test_common_landmark_adds_nothing(search):
    dam, temple = clue("a", "landmark", value="dam"), clue("b", "landmark", value="temple")
    assert proof(search.search([dam, temple]), "Burhanpur", "b")["points"] == 0


def test_landmarks_are_capped(search):
    clues = [clue(f"d{i}", "landmark", value="dam") for i in range(12)]
    assert result(search.search(clues), "Burhanpur")["score"] <= LANDMARK_CAP + len(clues)


def test_state(search):
    reply = search.search([clue("a", "region", value="MP")])
    assert proof(reply, "Khandwa", "a") == {"clue_id": "a", "status": "match", "points": 10,
                                           "detail": "In Madhya Pradesh"}
    assert proof(reply, "Pune", "a")["points"] == -20
    assert proof(reply, "Pune", "a")["status"] == "conflict"


def test_unsure_is_half(search):
    sure = clue("a", "region", value="Maharashtra")
    assert proof(search.search([{**sure, "certainty": "unsure"}]), "Pune", "a")["points"] == 5


def test_notes_never_score(search):
    note = clue("n", "note", value="Mother carried stones")
    assert search.search([note])["results"] == []
    assert search.search([STATION, TRAIN, note]) == search.search([STATION, TRAIN])


def test_score_is_the_sum_of_the_evidence(search):
    for r in search.search([STATION, TRAIN, clue("a", "landmark", value="dam")])["results"]:
        assert r["score"] == sum(e["points"] for e in r["evidence"])


def test_reject_and_spacing(search):
    first = search.search([STATION, TRAIN])
    assert "Ganesh Talai" not in [r["name"] for r in first["results"]]  # 1 km from Khandwa
    second = search.search([STATION, TRAIN], ["n1"])
    assert second["considered"] == first["considered"] - 1
    assert "Khandwa" not in [r["name"] for r in second["results"]]


def test_travel_without_a_place_is_not_used(search):
    reply = search.search([clue("a", "region", value="MP"), {**TRAIN, "from_clue": None}])
    assert proof(reply, "Khandwa", "c2")["status"] == "unknown"


def test_travel_fades():
    low, high = travel_range(TRAIN)
    assert travel_fit(80, low, high) == 1
    assert 0 < travel_fit(150, low, high) < 1
    assert travel_fit(400, low, high) == 0


def idea(name, state=None):
    return {"name": name, "state": state}


def test_suggestions_are_checked_on_the_map(search):
    ideas = [idea("Khandwa"), idea("Atlantis"), idea("Pune", "Madhya Pradesh")]
    reply = search.search([clue("c1", "landmark", value="dam")], suggestions=ideas)
    found = proof(reply, "Khandwa", "suggestion")
    assert found["points"] == SUGGESTED_FIRST and "Only the AI" in found["detail"]
    for r in reply["results"]:  # one is not on the map, the other is in the wrong state
        assert r["name"] == "Khandwa" or all(e["clue_id"] != "suggestion" for e in r["evidence"])
        assert r["score"] == max(0, sum(e["points"] for e in r["evidence"]))


def test_suggestion_with_support_from_a_clue(search):
    reply = search.search([clue("c1", "landmark", value="dam")], suggestions=[idea("Burhanpur")])
    assert "whole story" in proof(reply, "Burhanpur", "suggestion")["detail"]
    assert reply["results"][0]["name"] == "Burhanpur"


def test_suggestions_work_without_other_clues(search):
    reply = search.search([clue("c1", "note", value="Mangoes")], suggestions=[idea("Pune")])
    assert reply["results"][0]["name"] == "Pune"


def test_places_named_without_a_journey_count_half(search):
    far = clue("c1", "name", value="Khandwa", role="other_place", kind="town")
    points = [e["points"] for r in search.search([far])["results"] for e in r["evidence"]]
    assert 0 < max(points) <= NAME_POINTS / 2


def test_repeating_a_name_from_the_story_is_not_an_idea(search):
    heard = clue("c1", "name", value="Poona", role="home")
    same = search.search([heard], suggestions=[idea("Poona")])
    assert same == search.search([heard])
    new = search.search([heard], suggestions=[idea("Pune")])  # the AI worked out the real name
    assert proof(new, "Pune", "suggestion")["points"] == SUGGESTED_FIRST


def test_ideas_unlike_the_remembered_name_count_less(search):
    def points(name, kind):
        heard = clue("c1", "name", value=name, role="home", kind=kind)
        return proof(search.search([heard], suggestions=[idea("Pune")]), "Pune", "suggestion")["points"]
    assert points("Khandwa", "town") <= SUGGESTED_FIRST * 0.6
    assert points("Poona", "town") > points("Khandwa", "town")
    assert points("Khandwa", "neighbourhood") == SUGGESTED_FIRST  # the town can have any name
