import json
import sys
from pathlib import Path
from threading import BoundedSemaphore
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import main

SHARED = Path(__file__).parents[2] / "shared"


@pytest.fixture(scope="module")
def client():
    with TestClient(main.app) as c:
        yield c


@pytest.fixture(autouse=True)
def fresh_limits():
    main.extract_limit.seen.clear()
    main.search_limit.seen.clear()


def example(name):
    return json.loads((SHARED / f"{name}.example.json").read_text(encoding="utf-8"))


def same_shape(real, sample):
    if isinstance(sample, dict):
        return real.keys() == sample.keys() and all(same_shape(real[k], sample[k]) for k in sample)
    if isinstance(sample, list):
        return all(same_shape(item, sample[0]) for item in real)
    return isinstance(real, type(sample)) or (isinstance(sample, float) and isinstance(real, int))


class ExtractionError(Exception):
    pass


def fake_llm(extract):
    return SimpleNamespace(extract=extract, ExtractionError=ExtractionError)


def test_search_has_the_agreed_format(client):
    reply = client.post("/api/search", json={"clues": example("extract")["clues"], "rejected": []})
    assert reply.status_code == 200
    assert len(reply.json()["results"]) == 10
    assert same_shape(reply.json(), example("search"))


def test_extract_passes_the_answer_through(client, monkeypatch):
    monkeypatch.setitem(sys.modules, "llm", fake_llm(lambda story: example("extract")))
    reply = client.post("/api/extract", json={"story": "a station called Berampur"})
    assert reply.json() == example("extract")


def test_extract_hides_errors(client, monkeypatch, capsys):
    def broken(story):
        raise RuntimeError(f"bad: {story}")
    monkeypatch.setitem(sys.modules, "llm", fake_llm(broken))
    reply = client.post("/api/extract", json={"story": "secret words"})
    assert reply.status_code == 502
    assert "secret" not in reply.text + "".join(capsys.readouterr())


def test_extract_shows_messages_meant_for_people(client, monkeypatch):
    def busy(story):
        raise ExtractionError("Please try again in a minute.")
    monkeypatch.setitem(sys.modules, "llm", fake_llm(busy))
    reply = client.post("/api/extract", json={"story": "a"})
    assert (reply.status_code, reply.json()["detail"]) == (502, "Please try again in a minute.")


def test_story_limits(client, monkeypatch):
    monkeypatch.setitem(sys.modules, "llm", fake_llm(lambda story: example("extract")))
    assert client.post("/api/extract", json={"story": "a" * 5001}).status_code == 413
    assert client.post("/api/extract", json={"story": "  "}).status_code == 422
    codes = [client.post("/api/extract", json={"story": "a"}).status_code for _ in range(21)]
    assert codes == [200] * 20 + [429]


def test_bad_clue_is_refused_without_repeating_it(client):
    bad = {"clues": [{"id": "c1", "type": "landmark", "value": "my secret"}]}
    reply = client.post("/api/search", json=bad)
    assert reply.status_code == 422
    assert "secret" not in reply.text


def test_only_a_few_stories_are_read_at_once(client, monkeypatch):
    monkeypatch.setitem(sys.modules, "llm", fake_llm(lambda story: example("extract")))
    monkeypatch.setattr(main, "reading", BoundedSemaphore(1))
    with main.reading:
        assert client.post("/api/extract", json={"story": "a"}).status_code == 503
        assert client.post("/api/search", json={"clues": []}).status_code == 200
    for _ in range(2):  # the place is given back each time
        assert client.post("/api/extract", json={"story": "a"}).status_code == 200


def test_suggest_then_search(client, monkeypatch):
    llm = fake_llm(None)
    llm.suggest = lambda story: [{"name": "Nagpur", "state": "Maharashtra"}]
    monkeypatch.setitem(sys.modules, "llm", llm)
    ideas = client.post("/api/suggest", json={"story": "a big city"}).json()["suggestions"]
    reply = client.post("/api/search", json={"clues": [], "suggestions": ideas}).json()
    assert reply["results"][0]["name"] == "Nagpur"
