# HomeTrace

HomeTrace turns broken childhood memories into a short, explained list of places that could be home.

Someone separated from their family as a child may only remember a station name that sounds a bit off, a dam, or two hours on a train. You type in what you remember, check the clues it picked out, and get ten possible places on a map with the reason for each one. It covers Madhya Pradesh and Maharashtra.

Built for ForgeHacks December 2026, AI for Social Good track, by Chandrani and Maithily. The full plan is in [PROJECT.md](PROJECT.md).

## How it works

1. An AI model reads the story and pulls out clues. It never suggests a place.
2. The person checks each clue against their own words and fixes anything wrong.
3. Ordinary code compares the clues with 64,858 places and 1,422 stations from OpenStreetMap, and gives points for names that sound alike, journeys that fit and landmarks nearby.
4. Every card shows what matched, what didn't, and what the map can't tell us.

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

**To put it online,** `render.yaml` sets it up on [Render](https://render.com): choose New, then Blueprint, then this repo. The app fits in 512 MB of memory. The AI model doesn't, so it has to run on another machine.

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

We compare HomeTrace with a plain spelling search and with asking an AI model directly, on the same stories.

**The first test went badly.** On eight stories we had not tuned anything on, just asking the AI beat us:

| Method | Right place first | In the top ten |
|---|---|---|
| Plain spelling | 0 of 8 | 3 of 8 |
| Asking the AI | 2 of 8 | 4 of 8 |
| HomeTrace | 0 of 8 | 2 of 8 |

It showed us what was wrong. If someone mentioned Bombay, we pulled their home towards Bombay, even when it was a day's journey away. "Billa Nagar" matched every other Nagar. And when a person didn't know the name of their home at all, we had almost nothing to go on, while the AI could make a good guess from the work, the food and the landscape.

So we fixed the scoring and changed the design. The AI now suggests places too, and the map checks each one. [eval/FIRST_RUN.md](eval/FIRST_RUN.md) has every story from that run. Those eight are now practice stories, so a better score on them proves nothing. The final table will use new stories that we haven't tested on.

```bash
python eval/run.py
```

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [ODbL](https://opendatacommons.org/licenses/odbl/), downloaded from [Geofabrik](https://download.geofabrik.de/). `data/places.json.gz` is made from it and is under the same licence.
- Satellite picture: [EOxCloudless](https://cloudless.eox.at) by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016 & 2017), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its pixels are about 10 metres wide.
- Close-up photo in the "Houses" view: [World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9). Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community.
- Hills: [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) on AWS. Labels, rivers and railways: [OpenFreeMap](https://openfreemap.org) © [OpenMapTiles](https://www.openmaptiles.org/), data from OpenStreetMap.
- Website: React, Vite, MapLibre GL JS. Fonts: Mukta and Outfit (SIL Open Font License).
- The landscape on the first page was made with ChatGPT. The logo started as a ChatGPT sketch and was redrawn as a vector.
- Backend: FastAPI, Uvicorn, NumPy, RapidFuzz. Map data script: SciPy, Shapely. Tests: pytest, HTTPX.
