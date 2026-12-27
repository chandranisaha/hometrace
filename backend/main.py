"""The web API. Also serves the built website, so there is one link."""
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from pathlib import Path
from threading import BoundedSemaphore, Lock
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from score import Search

SITE = Path(__file__).parent.parent / "frontend" / "dist"
MAX_STORY = 5000

Id = Annotated[str, Field(min_length=1, max_length=40)]
Text = Annotated[str, Field(max_length=500)]
Certainty = Literal["sure", "unsure"]
Landmark = Literal["station", "river", "dam", "waterfall", "lake", "water_tower", "temple",
                   "mosque", "church", "fort", "police", "cinema", "market", "hill", "forest",
                   "quarry", "chimney"]


class Clue(BaseModel):
    id: Id
    certainty: Certainty = "sure"
    quote: Annotated[str, Field(max_length=MAX_STORY)] = ""


class NameClue(Clue):
    type: Literal["name"]
    value: Annotated[str, Field(min_length=1, max_length=100)]
    role: Literal["home", "other_place"]
    kind: Literal["station", "town", "village", "neighbourhood", "unknown"] = "unknown"


class LandmarkClue(Clue):
    type: Literal["landmark"]
    value: Landmark


class TravelClue(Clue):
    type: Literal["travel"]
    mode: Literal["train", "bus", "walk", "unknown"] = "unknown"
    hours: Annotated[float, Field(ge=0, le=200)] | None = None
    from_clue: Id | None = None


class RegionClue(Clue):
    type: Literal["region"]
    value: Annotated[str, Field(min_length=1, max_length=100)]


class NoteClue(Clue):
    type: Literal["note"]
    value: Text


AnyClue = Annotated[NameClue | LandmarkClue | TravelClue | RegionClue | NoteClue,
                    Field(discriminator="type")]


class Idea(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=100)]
    state: Literal["Madhya Pradesh", "Maharashtra"] | None = None


class SearchRequest(BaseModel):
    clues: Annotated[list[AnyClue], Field(max_length=40)]
    rejected: Annotated[list[Id], Field(max_length=500)] = []
    suggestions: Annotated[list[Idea], Field(max_length=10)] = []  # from /api/suggest, best first


class StoryRequest(BaseModel):
    story: str


class Limit:
    """At most `count` requests per `seconds`, for each visitor and optionally for everyone."""

    def __init__(self, count, seconds, everyone=None):
        self.count, self.seconds, self.everyone = count, seconds, everyone
        self.seen, self.lock = defaultdict(deque), Lock()

    def check(self, request: Request):
        now = time.monotonic()
        visitor = request.client.host if request.client else "unknown"
        limits = [(visitor, self.count)]
        if self.everyone:
            limits.append(("*", self.everyone))
        with self.lock:
            for key in [k for k, times in self.seen.items() if times[-1] <= now - self.seconds]:
                del self.seen[key]
            for key, most in limits:
                times = self.seen.get(key, ())
                while times and times[0] <= now - self.seconds:
                    times.popleft()
                if len(times) >= most:
                    raise HTTPException(429, "Too many requests. Please wait a little and try again.")
            for key, _ in limits:
                self.seen[key].append(now)


extract_limit = Limit(20, 600, everyone=200)  # one story is two requests: clues, then suggestions
reading = BoundedSemaphore(3)  # a story can take minutes, and must not hold up searches
search_limit = Limit(120, 60)


@asynccontextmanager
async def lifespan(app):
    app.state.search = Search()
    yield


app = FastAPI(title="HomeTrace", lifespan=lifespan)


@app.exception_handler(RequestValidationError)
async def bad_request(request, error):
    # The default reply repeats the input, which could be someone's story.
    problems = [{"where": ".".join(map(str, e["loc"])), "problem": e["msg"]} for e in error.errors()]
    return JSONResponse({"detail": problems}, status_code=422)


def ask_model(task, body: StoryRequest, request: Request):
    """Run one of the functions in llm.py on a story."""
    story = body.story.strip()
    if not story:
        raise HTTPException(422, "Please write a story first.")
    if len(story) > MAX_STORY:
        raise HTTPException(413, f"Please keep the story under {MAX_STORY} characters.")
    try:
        import llm
    except ModuleNotFoundError as error:
        if error.name != "llm":
            raise
        raise HTTPException(503, "Reading stories is not available yet.") from None
    extract_limit.check(request)
    if not reading.acquire(blocking=False):
        raise HTTPException(503, "Other stories are being read right now. Please try again in a minute.")
    try:
        return getattr(llm, task)(story)
    except llm.ExtractionError as error:  # written for the person using the site
        raise HTTPException(502, str(error)) from None
    except Exception as error:
        # Only the type: the message could contain part of the story.
        print(f"{task} failed: {type(error).__name__}")
        raise HTTPException(502, "Could not read the story just now. Please try again.") from None
    finally:
        reading.release()


@app.get("/api/about")
def about():
    """Who runs the AI model, so the story page can say where a story goes."""
    import llm
    return {"ai": "google" if llm.GEMINI_KEY else "own"}


@app.post("/api/extract")
def extract_clues(body: StoryRequest, request: Request):
    return ask_model("extract", body, request)


@app.post("/api/suggest")
def suggest_places(body: StoryRequest, request: Request):
    """Places the AI can think of. Send them to /api/search, which checks them on the map."""
    return {"suggestions": ask_model("suggest", body, request)}


@app.post("/api/search")
def search_places(body: SearchRequest, request: Request):
    search_limit.check(request)
    clues = [c.model_dump() for c in body.clues]
    if len({c["id"] for c in clues}) != len(clues):
        raise HTTPException(422, "Each clue needs its own id.")
    return request.app.state.search.search(
        clues, body.rejected, [s.model_dump() for s in body.suggestions])


if SITE.is_dir():
    app.mount("/", StaticFiles(directory=SITE, html=True), name="site")
