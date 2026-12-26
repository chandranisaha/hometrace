# HomeTrace

**Finding a lost home from childhood memories.**

| | |
|---|---|
| Event | ForgeHacks December 2026 |
| Track | AI for Social Good |
| Team | Chandrani and Maithily |
| Deadline | **27 Dec 2026, 10:30 PM IST** (12:00 PM ET). Our own target is 9:00 PM IST. |
| Who does what | See [SPLIT.md](SPLIT.md) |

## 1. What it is

A person who was separated from their family as a child often remembers fragments: a station name that sounds slightly wrong, a dam, a temple, two hours on a train. HomeTrace turns those fragments into a map search and shows the ten places that fit best, with the reason for each one.

It is a web app. It uses an AI model to understand the story and ordinary code to search public map data.

**One sentence for judges:** *HomeTrace turns broken childhood memories into a short, explained list of places that could be home.*

## 2. Why it matters

**Saroo Brierley.** At five, he fell asleep on a train in India and ended up about [1,500 km away in Kolkata](https://blog.google/products/earth/a-long-way-home-with-help-from-google/). He was adopted in Australia. He remembered the station as "Berampur" and his neighbourhood as "Ginestlay". They were [Burhanpur station and Ganesh Talai, in Khandwa](https://www.litcharts.com/lit/a-long-way-home-a-memoir/symbols/ginestlay-and-berampur). He spent years searching Google Earth by hand. The film *Lion* tells his story.

**Li Jingwei.** Abducted in China at about four, he [drew his village from memory](https://www.cbsnews.com/news/map-man-family-reunion-abducted-1989-china) and posted it online. Police matched it to a village, and he met his mother again after more than 30 years.

**It still happens in India.** In 2025, a man [got home after 29 years](https://www.etvbharat.com/en/!offbeat/missing-in-ambala-haryana-at-the-age-of-9-reached-home-after-29-years-through-google-maps-enn25051905577) after spotting a dargah opposite a police station on Google Maps.

All three did the search by hand or by luck. We are building the search tool they did not have.

**Who it is for**
- Adults who were separated from their family as children.
- Social workers and child-welfare staff helping someone who knows only fragments.

## 3. What the user does

1. **Tells their story** in English, Hindi or Hinglish.
2. **Checks the clues.** The app lists what it understood, each with the user's own words beside it. They can fix, delete or mark a clue as unsure.
3. **Answers one or two gentle questions,** such as "What do you remember seeing near the station?"
4. **Sees ten possible places** on a map. Each card shows what matches, what conflicts and what is unknown.
5. **Reacts.** They change a clue or reject a place, and the list re-ranks immediately.
6. **Downloads a clue file** to take to the police or a child-welfare organisation.

## 4. The rule that makes it trustworthy

**AI reads the story and has ideas. Code checks every place against the map.**

| AI does | Code does |
|---|---|
| Pulls clues out of the story | Checks that each quote really appears in the story |
| Suggests the next question | Matches names by sound and spelling |
| Suggests up to ten places | Looks each one up on the map and drops any that is not there |
| | Measures distances and scores places |
| | Writes every place name, distance and score on screen |

At first the AI was not allowed to name a place, because we could not tell a real match from something it had read about. Our first test changed that: when people did not know the name of their home, clues alone found almost nothing. So the AI may now suggest places, but it never supplies a location, a distance or a score. The card marks its ideas, and they can be switched off. This is also close to what won first place in October: [Prakira](https://github.com/rofiperlungoding/prakira) let AI write advice while code supplied every number.

## 5. Scope

**Must have**
- Madhya Pradesh and Maharashtra only.
- Typed stories in English, Hindi and Hinglish.
- Clue list with quotes, editing, map, ten explained results, live re-ranking.
- Downloadable clue file.
- Test results against two simpler methods.

**Only if everything above works by 5:00 PM**
- Voice input.
- Uploading a hand-drawn map, as Li Jingwei did.
- Directions, such as "the river was behind the station".

**Not doing**
- Face matching, searching for named people, user accounts, all of India, a mobile app.

## 6. How it fits together

```mermaid
flowchart LR
  A[Story] --> B[AI extracts clues]
  B --> C[Code checks quotes]
  C --> D[User confirms or edits]
  D --> E[Code scores every place]
  P[(places data<br/>prepared in advance)] --> E
  E --> F[Map + 10 explained results]
  F -->|edit a clue or reject a place| E
  F --> G[Clue file]
```

| Part | Choice | Why |
|---|---|---|
| Backend | Python, FastAPI | Best libraries for map data and text matching |
| Frontend | React, TypeScript, Vite, MapLibre | Quick to build; a tilted 3D satellite map that needs no key |
| Data | One prepared file loaded into memory | No live map queries, so the demo cannot stall |
| AI | One function in `backend/llm.py` that returns the clue format below | We can change provider without touching anything else |
| Hosting | FastAPI also serves the built frontend | One deployment, one link |

**AI model:** `claude-opus-5-6` with structured outputs is a good default. At $4 per million input tokens and $20 per million output, a story should cost around $0.05 (our estimate, so check the first few calls). It keeps data for 30 days, which the privacy note must say. If you have free credits with another provider, use those instead.

```
hometrace/
  PROJECT.md  SPLIT.md  README.md
  .env.example            # never commit .env
  shared/                 # example JSON both sides build against
  data/                   # scripts to build places data; raw downloads are git-ignored
  backend/                # main.py  llm.py  names.py  score.py
  frontend/
  eval/                   # test stories, runner, results
```

## 7. The agreed data format

This is what lets us work at the same time. **Change it only after telling each other.** The numbers in the examples are illustrative.

### `POST /api/extract`

Request: `{ "story": "..." }`

```json
{
  "clues": [
    { "id": "c1", "type": "name", "value": "Berampur", "role": "other_place",
      "kind": "station", "certainty": "sure", "quote": "a station called Berampur" },
    { "id": "c2", "type": "travel", "mode": "train", "hours": 2, "from_clue": "c1",
      "certainty": "unsure", "quote": "maybe two hours on the train from home" },
    { "id": "c3", "type": "landmark", "value": "dam",
      "certainty": "sure", "quote": "we played near the dam" },
    { "id": "c4", "type": "note", "value": "Mother carried stones at building sites",
      "certainty": "sure", "quote": "my mother carried stones" }
  ],
  "follow_up": "What else do you remember seeing near your house?"
}
```

| Field | Allowed values |
|---|---|
| `type` | `name`, `landmark`, `travel`, `region`, `note` |
| `role` (names) | `home` or `other_place` |
| `kind` (names) | `station`, `town`, `village`, `neighbourhood`, `unknown` |
| `mode` (travel) | `train`, `bus`, `walk`, `unknown` |
| `certainty` | `sure` or `unsure` |
| `value` (landmarks) | `station`, `river`, `dam`, `waterfall`, `lake`, `water_tower`, `temple`, `mosque`, `church`, `fort`, `police`, `cinema`, `market`, `hill`, `forest`, `quarry`, `chimney` |
| `value` (region) | A state name |

**`role` matters.** Saroo's "Berampur" was not his home. It was a station a train ride away. A tool that treats every name as "home" would search the wrong place.

**`note`** holds food, festivals, family details and anything else we cannot search. Notes go in the clue file and never affect the score. We say this on screen.

### `POST /api/suggest`

Request: `{ "story": "..." }`. Reply: up to ten places the AI can think of, best first.

```json
{ "suggestions": [ { "name": "Nagpur", "state": "Maharashtra" } ] }
```

### `POST /api/search`

Request: `{ "clues": [...], "rejected": ["place_id"], "suggestions": [...] }`

`suggestions` is optional. Send what `/api/suggest` returned. We look for each one on the map, and drop any that is not there. A suggested place has one more piece of evidence, with `"clue_id": "suggestion"`. Its `detail` says so when only the AI points there and no clue on the map does.

```json
{
  "considered": 48210,
  "results": [
    {
      "place_id": "n123", "name": "Khandwa", "name_local": "खंडवा",
      "kind": "town", "state": "Madhya Pradesh", "lat": 21.82, "lon": 76.35,
      "score": 71,
      "evidence": [
        { "clue_id": "c1", "status": "match", "points": 31,
          "detail": "Burhanpur station sounds like \"Berampur\" and is 57 km away" },
        { "clue_id": "c2", "status": "match", "points": 0,
          "detail": "57 km fits about two hours by train. Counted in the Burhanpur score." },
        { "clue_id": "c3", "status": "unknown", "points": 0,
          "detail": "No dam on the map within 10 km. The map may be incomplete." }
      ]
    }
  ]
}
```

`status` is `match`, `conflict` or `unknown`.

## 8. The place data

**Source:** OpenStreetMap, through [Geofabrik's India downloads](https://download.geofabrik.de/asia/india.html). We need **Central Zone** (about 328 MB, for Madhya Pradesh) and **Western Zone** (about 191 MB, for Maharashtra).

**Steps**
1. Read both files with `pip install osmium`.
2. Keep places: `place=city|town|village|suburb|neighbourhood|hamlet`. Keep `name`, `name:en`, `name:hi`, `name:mr`, `alt_name` and `old_name`.
3. Keep landmarks using the tags below.
4. Use state borders to keep only our two states.
5. For each place, store the distance to the **nearest** landmark of each type.
6. Save one file. The app never needs the raw downloads.

| Landmark | OpenStreetMap tag |
|---|---|
| station | `railway=station` or `halt` |
| river / dam / waterfall | `waterway=river` / `dam` / `waterfall` |
| lake | `natural=water` |
| water_tower / chimney | `man_made=water_tower` / `chimney` |
| temple / mosque / church | `amenity=place_of_worship` with `religion=hindu` / `muslim` / `christian` |
| fort | `historic=fort`, or `historic=castle` with `castle_type=fort` |
| police / cinema / market | `amenity=police` / `cinema` / `marketplace` |
| hill / forest | `natural=peak` / `natural=wood` or `landuse=forest` |
| quarry | `landuse=quarry` |

Rivers, lakes and forests are shapes, not points. Use the points along their edges when measuring distance.

**Credit:** show "© OpenStreetMap contributors" on the map and in the README. Their licence requires it.

## 9. How places are scored

Start with these numbers, then adjust them on practice stories only, never on the final test.

| Clue | Points | How |
|---|---|---|
| Name of home | Up to 40 | Similarity from section 10. Nothing at 0.5, rising to 40 for a perfect match. |
| Name of another place | Up to 40 | Find the 20 best-matching places. Score each by its name points × how well its distance fits the travel clue. Keep the best. Without a journey time it can earn at most 20, because people also name places far from home. |
| Landmark | Up to 15 each, 45 total | Full within 2 km, fading to zero at 10 km. **Rare landmarks count more:** multiply by `ln(N/n) / ln(N)`, where `n` of the `N` places have one within 10 km. |
| State | +10 or −20 | Match or conflict |
| AI suggestion | 40 for the first, down to 15 for the tenth | Only if the place is on our map, in the right state. Nothing if it just repeats a name from the story. Down to half if it sounds nothing like the home name they remember, unless that is the name of a neighbourhood or station. |
| Unsure clue | Half points | Applies to every clue type except the name of home, where the similarity already says how far off it is |

**Travel ranges (straight-line, our assumptions):** train 20–60 km per hour, bus 15–40, walking 2–5. A child's sense of time is poor, so points fade outside the range instead of dropping to zero.

**Missing is not wrong.** OpenStreetMap is incomplete in rural India. If there is no dam on the map, the card says "unknown" and the score stays the same. It never says "conflict".

**Score is not probability.** Show it as a bar or a rank, never as "71% likely".

## 10. What we already tested

Tested on 27 Dec using [open railway station data](https://github.com/datameet/railways), with 1,331 stations inside our two states.

| Test | Result |
|---|---|
| "Berampur", matched by sound | Burhanpur came **2nd** |
| "Berampur", matched by plain spelling | Burhanpur came **4th** |
| 24 easy misspellings we made up ("Bopal", "Kandva") | Plain spelling put all 24 first. Sound matching put 23 first and all 24 in the top 10. |
| Distance from Khandwa to Burhanpur | 57 km in a straight line |

**What this tells us**
1. **Easy misspellings prove nothing.** Plain spelling already solves them. Our test needs badly misheard names and stories where the name alone is not enough.
2. **Landmarks and travel must do real work.** There are far more villages than stations, so many names will look alike.
3. **Do not trust the station file's `state` field.** It was blank for 668 of the 1,331. Use borders instead.

**Not tested yet:** anything using the OpenStreetMap downloads. Check early how many villages and landmarks they contain.

This is the matcher behind those results. Use it as the starting point for `backend/names.py` (`pip install rapidfuzz`).

```python
import re
from rapidfuzz.distance import JaroWinkler

NOISE = r"\b(jn|junction|road|rd|halt|city|cantt|town)\b"
SOUNDS = [("chh", "c"), ("ch", "c"), ("bh", "b"), ("ph", "f"), ("th", "t"),
          ("dh", "d"), ("kh", "k"), ("gh", "g"), ("jh", "j"), ("sh", "s"),
          ("w", "v"), ("z", "j"), ("q", "k"), ("x", "ks")]
CLOSE = {frozenset(p) for p in ("mn", "bv", "bp", "td", "kg", "sj", "rl", "cs", "dr", "fp", "cj")}

def clean(s):
    return re.sub(r"[^a-z]", "", re.sub(NOISE, "", s.lower()))

def sound_key(s):
    s = clean(s)
    for a, b in SOUNDS:
        s = s.replace(a, b)
    s = re.sub(r"(.)\1+", r"\1", s.replace("h", "").replace("y", ""))
    return s[:1] + re.sub("[aeiou]", "", s[1:])

def sound_distance(a, b):
    d = [[i + j if i * j == 0 else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            x, y = a[i - 1], b[j - 1]
            swap = 0 if x == y else 0.4 if frozenset((x, y)) in CLOSE else 1
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + swap)
    return d[-1][-1]

def similarity(heard, real):
    a, b = sound_key(heard), sound_key(real)
    sound = 1 - sound_distance(a, b) / max(len(a), len(b), 1)
    return 0.6 * sound + 0.4 * JaroWinkler.similarity(clean(heard), clean(real))
```

It only reads English letters. For Hindi input, ask the AI to return `value` in English letters and keep the original words in `quote`.

## 11. How we prove it works

**Test stories: aim for 20.** Each one describes a real place in our two states from memory, the way an adult would describe somewhere they left as a child.

- **Best source:** friends who know a place there, such as a home town or a grandparent's village.
- **Backup:** Maithily writes stories from places she picks, and Chandrani does not see the answers until the scoring is final. Report how many came from each source.

**Compare three methods on the same stories**

| Method | What it shows |
|---|---|
| Plain spelling match on names | Whether our approach beats a simple search box |
| Asking the AI directly for ten places | Whether our map search beats a chatbot |
| HomeTrace | Our result |

**Report:** how often the right place is first, how often it is in the top ten, and the typical rank. Count a town as correct if the answer is within 10 km. Publish the number whatever it is, and include one failure with an explanation.

**Do not use Saroo's story as proof.** The AI has read about it. Use it to explain the idea and use the new stories as evidence.

## 12. Safety and privacy

- Say **"possible match"**. Never say "found".
- Results are towns and neighbourhoods, never a house. The "Houses" view shows a close-up photo so a person can recognise streets, and says that the pin is only the middle of the place.
- No searching for a named person, and no face matching. This stops the tool being used to track someone down.
- Do not save stories on our server. Tell users that the text goes to an AI provider, and for how long it is kept.
- Follow-up questions must be open. Ask "What was near the station?", not "Was there a dam?" Leading questions can create false memories.
- Show help on every results page: child helpline **1098**, emergency **112**, and the government's [Mission Vatsalya portal](https://pib.gov.in/PressReleasePage.aspx?PRID=2287687) for missing and found children.
- A match is a lead for police or child-welfare staff to verify. Only they, and DNA tests, can confirm a family.

## 13. How we meet the judging criteria

All five count equally.

| Criterion | What we show |
|---|---|
| Real-world impact | Three true stories and a clear user |
| Technical work and AI use | AI extraction with checked quotes, sound matching, explained scoring |
| Innovation | We found no existing tool that does this. The closest, [SPOT](https://github.com/dw-innovation/SPOT), searches maps in plain language but is not built for misheard names or uncertain memories. |
| Execution | A live link that works on a stranger's phone |
| Presentation | A story people remember, then the list narrowing on screen |

## 14. The video (3 minutes at most)

| Time | What we show |
|---|---|
| 0:00–0:25 | "He was five. He remembered a station called Berampur. It took him years to find the right one." |
| 0:25–0:40 | What HomeTrace does, in one sentence |
| 0:40–1:40 | Live demo with a **new** story. Clues appear, then ten places on the map. |
| 1:40–2:00 | Change one clue and watch the list re-rank |
| 2:00–2:25 | How it works: AI reads, code searches |
| 2:25–2:45 | Test results, including a failure |
| 2:45–3:00 | Safety, and who we would work with next |

Do not use clips, stills or music from *Lion*.

## 15. Submission checklist

These come from search excerpts of the rules, because the Devpost page could not be opened directly. **Check each one on Devpost before submitting.**

- [ ] Both of us are on the Devpost team and are current students
- [ ] Track set to AI for Social Good
- [ ] Title and short description
- [ ] Public video, 3 minutes or less, opened once in a private window
- [ ] Public GitHub repo with a clear README
- [ ] Written description and screenshots
- [ ] Live link works in a private window and on a phone
- [ ] README credits OpenStreetMap and every library and dataset we used
- [ ] README says which AI tools helped us build it
- [ ] No keys or friends' names in the repo, and no stories people asked us not to publish

## 16. What could go wrong

| Risk | What we do |
|---|---|
| Map data is too thin in villages | Rank towns and station areas first, and say so |
| Data preparation takes too long | At 11:00 AM, switch to stations and towns only |
| AI misreads a clue | The user checks every clue before the search |
| AI service fails during judging | Include three sample stories with saved clues, so the search still works |
| Free hosting goes to sleep | Open the link before judging, and rely on the video |
| Results are weak | Report them honestly and explain which clues helped |
