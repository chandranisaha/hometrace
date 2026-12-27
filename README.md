# HomeTrace

HomeTrace turns broken childhood memories into a short, explained list of places that could be home.

Someone separated from their family as a child may only remember a station name that sounds a bit off, a dam, or two hours on a train. You type in what you remember, check the clues it picked out, and get ten possible places on a map with the reason for each one. It covers Madhya Pradesh and Maharashtra.

Built for ForgeHacks December 2026, AI for Social Good track, by Chandrani and Maithily. **[Try it](https://hometrace.onrender.com)** (the first visit can take about a minute, while the free server wakes up) or **[watch the demo video](https://www.youtube.com/watch?v=txkYCuVETBQ)** (under 3 minutes). The two-page summary is in [docs/HomeTrace-brief.pdf](docs/HomeTrace-brief.pdf), and the full plan is in [PROJECT.md](PROJECT.md).

![The results page: ten possible places on a map, with the reasons for each one](docs/screenshot-places.jpg)

## How it works

![The AI reads clues and suggests places, code checks and scores them, and the person decides](docs/architecture.png)

1. An AI model reads the story and pulls out clues. It also suggests up to ten places that could fit.
2. The person checks each clue against their own words and fixes anything wrong.
3. Ordinary code compares the clues with 64,858 places and 1,422 stations from OpenStreetMap, and gives points for names that sound alike, journeys that fit and landmarks nearby. The AI's suggestions get points too, but only if the place is on our map. You can switch them off.
4. Every card shows what matched, what didn't, and what the map can't tell us. If a place is there because the AI suggested it, the card says so.

A name can be home or somewhere else. If you remember a station two hours away, we search around stations that sound like it, not at them.

A result is a possible match, not an answer. Only the police, child-welfare staff and DNA tests can confirm a family. In India, the child helpline is **1098** and the emergency number is **112**.

## Run it

You need Python 3.12 or newer.

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r backend/requirements.txt
uvicorn main:app --app-dir backend --reload
```

That starts the API at http://localhost:8000, with its docs at http://localhost:8000/docs. To see the website at the same address, build it first (needs Node 24), then start the server again:

```bash
cd frontend
npm ci
npm run build
```

Reading stories needs [Ollama](https://ollama.com) and an open model. No API key is needed, and searching works without it.

```bash
ollama pull gemma4:31b
```

On a smaller computer, use `gemma4:e4b` and set `HOMETRACE_MODEL=gemma4:e4b`. If Ollama runs on another machine, set `HOMETRACE_OLLAMA` to its address.

**With Docker,** which builds the website and the API together:

```bash
docker build -t hometrace .
docker run -p 8000:8000 hometrace
```

**To put it online,** `render.yaml` sets it up on [Render](https://render.com): choose New, then Blueprint, then this repo. The app fits in 512 MB of memory. The AI model doesn't, so Render asks for a `GEMINI_API_KEY` and the site uses `gemini-3.5-flash-lite`, which has a free tier. If it is busy, it tries `gemini-3.1-flash-lite` and then `gemma-4-31b-it`. On the free tier Google may use the text to improve its products, so the site warns people not to enter a real, private story there. For real cases, run it with Ollama on your own machine, so that no story goes to an outside company. Our test results below come from Gemma 4 (31B) with Ollama, not from the public demo's model.

**To use a stronger AI model,** set `GEMINI_API_KEY` and put the name of any text model on the Gemini API in `GEMINI_MODEL`. With Ollama, set `HOMETRACE_MODEL` instead. A stronger model may read stories better and suggest better places, but we have only run our 109-story test with Gemma 4 (31B).

**Tests**

```bash
pip install -r backend/requirements-dev.txt
pytest backend/tests
```

**Rebuild the map data.** You don't need this to run the app, because the finished file is in the repo. Put `central-zone-latest.osm.pbf` and `western-zone-latest.osm.pbf` from [Geofabrik](https://download.geofabrik.de/asia/india.html) in `data/raw/`, then:

```bash
pip install -r data/requirements.txt
python data/build_places.py
```

It took a little over a minute on our laptop.

## What is in the map data

| | Madhya Pradesh | Maharashtra |
|---|---|---|
| Cities and towns | 312 | 438 |
| Villages and hamlets | 30,579 | 31,886 |
| Suburbs and neighbourhoods | 144 | 1,499 |
| Named stations | 612 | 810 |

The map has gaps. Only 29% of places have a Hindu temple mapped within 10 km, which can't be right on the ground. That is why a missing landmark counts as "unknown" and never against a place.

## Does it work?

**Better than the simpler ways, but not every time.** We wrote 109 new stories, froze the stories and the scoring, and scored them once. The right place was in our ten for 82 of them.

| Method | Right place first | In the top ten |
|---|---|---|
| Plain spelling | 19 of 109 | 53 of 109 |
| Asking the AI | 33 of 109 | 64 of 109 |
| HomeTrace, clues only | 50 of 109 | 74 of 109 |
| **HomeTrace** | **55 of 109** | **82 of 109** |

An answer counts as right within 10 km. With 109 stories, the true top-ten rate is probably somewhere between 66% and 82%.

It depends a lot on whether the person remembers a name:

| What they remember | Stories | HomeTrace, top ten | Asking the AI, top ten |
|---|---|---|---|
| A name that is slightly wrong | 43 | 36 | 29 |
| A name that is very wrong | 44 | 35 | 24 |
| No name for home | 22 | 11 | 11 |

By language, the right place was in the top ten for 39 of 55 stories in English, 19 of 27 in Hinglish, 14 of 16 in Hindi and 10 of 11 in Marathi.

**What this test can't show.** These are not real people's memories. We wrote them with AI help, from facts about each place on Wikipedia, and chose the misspellings ourselves. Real memories are messier and hold fewer facts. The AI has probably read the same Wikipedia pages too, which helps it here. And when the person has no name for home, we do no better than asking the AI.

Everything is in [eval/hundred](eval/hundred), with the AI's replies saved, so you can repeat the table without the model:

```bash
python eval/run.py --folder eval/hundred
```

### Stories from published memories

This test is closer to real life, but much smaller. On seven stories we had never tested on, run once with the scoring frozen, HomeTrace beat asking the AI, but a plain spelling search found one more place than we did.

| Method | Right place first | In the top ten |
|---|---|---|
| Plain spelling | 3 of 7 | **5 of 7** |
| Asking the AI | 1 of 7 | 2 of 7 |
| HomeTrace, clues only | 1 of 7 | 1 of 7 |
| **HomeTrace** | **3 of 7** | 4 of 7 |

Seven stories is a small test, so treat this as a first sign and not as proof. The facts come from published childhood memories. We wrote the stories in our own words, with AI help, and misspelled the place names ourselves. Those misspellings are close to the real names, which helps a spelling search. Real memories may be further off.

**Where it failed.** In one story the child remembers "Shigonda". The place is Shrigonda, and the spelling search puts it first. We missed it. The AI wrote the name down as an unsure village, so our scoring gave it half points, and less again because Shrigonda is a town. Shegaon, a town the AI suggested, then scored higher. A close match to a remembered name should be harder to beat. We fixed this after the final test. On the same seven stories the app now gets 6 in the top ten, but that doesn't count as a result, because we had already seen the answers. The table shows the version we tested.

Everything is in [eval/final](eval/final), with the AI's replies saved, so anyone can repeat the table without the model. Use the version from before that fix:

```bash
git checkout e5f60b2
python eval/run.py --folder eval/final
git checkout main
```

### The first test went badly

On eight stories we had not tuned anything on, just asking the AI beat us:

| Method | Right place first | In the top ten |
|---|---|---|
| Plain spelling | 0 of 8 | 3 of 8 |
| Asking the AI | 2 of 8 | 4 of 8 |
| HomeTrace | 0 of 8 | 2 of 8 |

It showed us what was wrong. If someone mentioned Bombay, we pulled their home towards Bombay, even when it was a day's journey away. "Billa Nagar" matched every other Nagar. And when a person didn't know the name of their home at all, we had almost nothing to go on, while the AI could make a good guess from the work, the food and the landscape.

So we fixed the scoring and changed the design. The AI now suggests places too, and the map checks each one. [eval/FIRST_RUN.md](eval/FIRST_RUN.md) has every story from that run. Those eight then became practice stories, so a better score on them proves nothing.

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [ODbL](https://opendatacommons.org/licenses/odbl/), downloaded from [Geofabrik](https://download.geofabrik.de/). `data/places.json.gz` is made from it and is under the same licence.
- Satellite picture: [EOxCloudless](https://cloudless.eox.at) by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016 & 2017), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its pixels are about 10 metres wide.
- Close-up photo in the "Houses" view: [World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9). Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community.
- Hills: [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) on AWS. Labels, rivers and railways: [OpenFreeMap](https://openfreemap.org) © [OpenMapTiles](https://www.openmaptiles.org/), data from OpenStreetMap.
- Website: React, Vite, MapLibre GL JS. Fonts: Mukta and Outfit (SIL Open Font License).
- AI tools that helped us build this: AI coding assistants helped write code, tests and the test stories. ChatGPT made the landscape on the first page and the first sketch of the logo, which was redrawn as a vector. It also helped with the demo video's script and story pictures. The video's voice is Google Gemini.
- Backend: FastAPI, Uvicorn, NumPy, RapidFuzz. Map data script: SciPy, Shapely. Tests: pytest, HTTPX.
