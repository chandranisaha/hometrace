"""Compare four ways of finding a place from a story, and print the results table.

    python eval/run.py            use saved AI replies where we have them
    python eval/run.py --fresh    ask the AI again

Reads   eval/stories.json   [{"id": "s1", "source": "friend" or "team", "story": "..."}]
        eval/answers.json   {"s1": {"name": "Khandwa", "lat": 21.82, "lon": 76.35}}
Saves   eval/ai_replies.json   what the AI said, so anyone can repeat the table without the model
        eval/results.json      the rank each method gave the right place, story by story
        eval/results.md        the table for the README

The right place counts as found when an answer is within 10 km of it.
"""
import argparse
import hashlib
import json
import statistics
import sys
from pathlib import Path

import numpy as np
from rapidfuzz.distance import JaroWinkler
from rapidfuzz.process import cdist

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "backend"))

from llm import MODEL, ask_json, extract, suggest  # noqa: E402
from names import to_english  # noqa: E402
from score import Search, distance_km  # noqa: E402

CLOSE_KM = 10
TOP = 10
METHODS = ("Plain spelling", "Asking the AI", "HomeTrace, clues only", "HomeTrace")


PLACES = {
    "type": "object",
    "properties": {"places": {"type": "array", "items": {
        "type": "object",
        "properties": {"name": {"type": "string"}, "state": {"type": "string"},
                       "lat": {"type": "number"}, "lon": {"type": "number"}},
        "required": ["name", "state", "lat", "lon"]}}},
    "required": ["places"],
}


def ask_ai(story):
    """The chatbot method: ten places straight from the same model, with no map data."""
    reply = ask_json(
        "A person describes a home in Madhya Pradesh or Maharashtra, India, that they left as a "
        "young child. Names may be misheard. List the ten real places that are most likely to be "
        "their home, best guess first, with coordinates.",
        f"<story>\n{story}\n</story>", PLACES)
    return reply["places"][:TOP]


def read_story(story):
    return extract(story)["clues"]


class Replies:
    """AI replies saved on disk, keyed by the model and the exact story text."""

    def __init__(self, path, fresh):
        self.path = path
        self.saved = json.loads(path.read_text("utf-8")) if path.exists() and not fresh else {}

    def get(self, kind, story, ask):
        key = f"{kind}:{MODEL}:{hashlib.sha256(story.encode()).hexdigest()[:16]}"
        if key not in self.saved:
            self.saved[key] = ask(story)
            self.path.write_text(json.dumps(self.saved, ensure_ascii=False, indent=1), "utf-8", newline="\n")
        return self.saved[key]


class PlainSpelling:
    """What a simple search box does: compare the letters of every name in the story."""

    def __init__(self, places):
        pairs = [(name.lower(), i) for i, names in enumerate(places.raw_names)
                 for name in names.values()]
        self.names, self.owner = [p[0] for p in pairs], np.array([p[1] for p in pairs])
        self.places = places

    def search(self, clues):
        heard = [to_english(c["value"]).lower() for c in clues if c["type"] == "name"]
        if not heard:
            return []
        best = cdist(heard, self.names, scorer=JaroWinkler.similarity).max(axis=0)
        found = dict.fromkeys(int(i) for i in self.owner[np.argsort(-best, kind="stable")[:200]])
        return [(self.places.lat[i], self.places.lon[i]) for i in list(found)[:TOP]]


def rank(points, answer):
    """1 for the first answer, None if the right place is not in the list."""
    for n, (lat, lon) in enumerate(points, start=1):
        if distance_km(answer["lat"], answer["lon"], lat, lon) <= CLOSE_KM:
            return n
    return None


def ai_rank(guesses, answer, places):
    """The model may know a name but not its coordinates, so either one can be right."""
    names = np.array([n.get("name:en", n.get("name", "")).lower() for n in places.raw_names])
    near = distance_km(answer["lat"], answer["lon"], places.lat, places.lon) <= CLOSE_KM
    for n, g in enumerate(guesses, start=1):
        same_name = (names == g["name"].lower()) & (places.state == g["state"])
        if rank([(g["lat"], g["lon"])], answer) or (same_name & near).any():
            return n
    return None


def table(rows):
    lines = ["| Method | Right place first | In the top ten | Typical rank when found |",
             "|---|---|---|---|"]
    for method in METHODS:
        ranks = [row["ranks"][method] for row in rows]
        found = [r for r in ranks if r]
        typical = f"{statistics.median(found):g}" if found else "never found"
        lines.append(f"| {method} | {ranks.count(1)} of {len(ranks)} | {len(found)} of {len(ranks)} "
                     f"| {typical} |")
    sources = [row["source"] for row in rows]
    counts = ", ".join(f"{sources.count(s)} from {s}" for s in dict.fromkeys(sources))
    return "\n".join([*lines, "", f"{len(rows)} stories: {counts}."]) + "\n"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser()
    parser.add_argument("--fresh", action="store_true", help="ask the AI again")
    parser.add_argument("--folder", type=Path, default=HERE)
    args = parser.parse_args()

    stories = json.loads((args.folder / "stories.json").read_text("utf-8"))
    answers = json.loads((args.folder / "answers.json").read_text("utf-8"))
    without = [s["id"] for s in stories if s["id"] not in answers]
    if without:
        sys.exit(f"No answer for: {', '.join(without)}")

    search = Search()
    plain = PlainSpelling(search.places)
    replies = Replies(args.folder / "ai_replies.json", args.fresh)
    rows = []
    for s in stories:
        answer = answers[s["id"]]
        clues = replies.get("clues", s["story"], read_story)
        guesses = replies.get("guesses", s["story"], ask_ai)
        ideas = replies.get("suggestions", s["story"], suggest)
        alone, ours = ([(r["lat"], r["lon"]) for r in search.search(clues, suggestions=i)["results"]]
                       for i in ((), ideas))
        ranks = {"Plain spelling": rank(plain.search(clues), answer),
                 "Asking the AI": ai_rank(guesses, answer, search.places),
                 "HomeTrace, clues only": rank(alone, answer),
                 "HomeTrace": rank(ours, answer)}
        rows.append({"id": s["id"], "source": s["source"], "answer": answer["name"], "ranks": ranks})
        print(s["id"], answer["name"], ranks)

    (args.folder / "results.json").write_text(
        json.dumps(rows, ensure_ascii=False, indent=1), "utf-8", newline="\n")
    (args.folder / "results.md").write_text(table(rows), "utf-8", newline="\n")
    print("\n" + table(rows))


if __name__ == "__main__":
    main()
