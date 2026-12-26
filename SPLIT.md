# HomeTrace: who does what

**Chandrani builds the search. Maithily builds everything the user sees and says.** We meet at the data format in [PROJECT.md, section 7](PROJECT.md#7-the-agreed-data-format).

This split is a suggestion. If it suits you better the other way round, swap the names now, not halfway through.

| | Chandrani | Maithily |
|---|---|---|
| Main job | Map data, name matching, scoring | AI clue extraction, website, clue file |
| Owns these folders | `data/`, `backend/names.py`, `backend/score.py`, `backend/main.py`, `eval/run.py` | `backend/llm.py`, `frontend/`, `eval/stories.json` |
| Also leads | Deployment, test results | Test stories, video |
| Shared | `shared/`, README, submission | `shared/`, README, submission |

Edit only your own files. If you need a change in the other person's, ask.

## Timeline (27 December, IST)

| Time | Chandrani | Maithily |
|---|---|---|
| **1:30–3:00 AM** | Repo, folders, start both map downloads | M0 Send the story request to friends, set up the frontend |
| **Together, by 3:00 AM** | Save the two JSON examples from section 7 into `shared/` | Same |
| **3:00–8:30 AM** | Sleep | Sleep |
| **8:30–11:00 AM** | C1 Map data | M1 Clue extraction |
| **11:00 AM–1:00 PM** | C2 Name matching, start C3 | M2 Story and clue screens |
| **1:00 PM** | **Checkpoint 1** | **Checkpoint 1** |
| **1:45–4:00 PM** | Finish C3 Scoring, C4 API | M3 Map and result cards |
| **4:00 PM** | **Checkpoint 2: connect the two halves** | **Checkpoint 2** |
| **4:00–5:00 PM** | C5 Deploy | M4 Editing and re-ranking |
| **5:00–6:30 PM** | C6 Run the tests | M5 Clue file, safety text, phone layout |
| **6:30 PM** | **No new features after this** | **No new features after this** |
| **6:30–8:15 PM** | README, results table, screenshots | Record and edit the video |
| **8:15–9:00 PM** | Submit together | Submit together |
| **9:00–10:30 PM** | Spare time for problems only | Spare time for problems only |

## Chandrani's tasks

### C1. Map data
- Download Central Zone and Western Zone (PROJECT.md, section 8).
- Extract places and landmarks, and keep only our two states.
- For each place, store the distance to the nearest landmark of each type.
- Write down how many places and how many of each landmark you got.

**Done when:** one file loads in a few seconds and Khandwa, Burhanpur and five places you know look right.
**If it is not working by 11:00 AM:** use only towns, cities and stations, and move on.

### C2. Name matching
- Start from the code in PROJECT.md, section 10.
- Compare against every name a place has, including old and local ones.
- Try hard cases: "Berampur" for Burhanpur, "Ginestlay" for Ganesh Talai.

**Done when:** "Berampur" puts Burhanpur in the top 10 stations.

### C3. Scoring
- Follow PROJECT.md, section 9.
- Handle `home` and `other_place` names differently. This is the most important part of the search.
- Return a reason for every clue: match, conflict or unknown.
- Make one practice story for each clue type and check the reasons by hand.

**Done when:** a story with a misheard station, a travel time and one landmark gives ten sensible places in under two seconds.

### C4. API
- `POST /api/search` runs the scoring. `POST /api/extract` calls Maithily's function in `llm.py`.
- Reject stories over 5,000 characters, and limit requests per visitor so nobody can use up our AI credit.
- Do not log stories.

**Done when:** both addresses return exactly the format in section 7.

### C5. Deployment
- Serve the built frontend from FastAPI, so there is one link.
- Put the AI key in the host's settings, never in the repo.

**Done when:** Maithily can open the live link on a phone using mobile data.

### C6. Testing
- Freeze the scoring first. Then open the answers.
- Run all three methods on the same stories (PROJECT.md, section 11).
- Save the results table and choose one failure to explain.

**Done when:** one command reproduces the table in the README.

## Maithily's tasks

### M0. Ask for test stories (do this first)
People need time to reply, so send this before you sleep:

> Hi! We're building a hackathon project that finds a place from childhood memories. Do you know a town or village in Madhya Pradesh or Maharashtra well (home town, grandparents' village, anywhere)? Please describe it in 4–6 lines as if you left at age six and barely remember it. Get the names slightly wrong, the way a child would. Mention things nearby and how long journeys took. Then tell me the real name separately. We may include your description and the place in our public test data, but never your name. Tell us if you'd rather we didn't. English, Hindi or Hinglish is fine. Thank you!

- Save the replies in `eval/stories.json` without anyone's name.
- If someone says no to publishing, keep their story out of the repo.
- Keep the real answers in a separate file **outside the repo**. Chandrani should not see them until C6. Add them to `eval/` after that, so the results can be reproduced.
- If you have fewer than 20 by 2:00 PM, write the rest yourself and mark them as yours.

### M1. Clue extraction
- Write `extract(story)` in `backend/llm.py`. It returns the clue format from section 7.
- Tell the AI to extract only what the person said, never guess the real place, and copy quotes exactly.
- In code, drop any clue whose quote does not appear in the story.
- Ask for one open follow-up question, with no suggested answers.
- Try six stories: two English, two Hindi, two Hinglish.

**Done when:** all six return valid clues, and the AI never names the real place.

### M2. Story and clue screens
- A large text box, three sample stories, and a short privacy note.
- A list of clues with the person's own words beside each one.
- Buttons to edit, delete, or switch between sure and unsure.
- Build against the example file in `shared/`, so you do not need to wait for the backend.

**Done when:** you can go from a story to an edited clue list using the example data.

### M3. Map and results
- A Leaflet map with ten numbered markers and "© OpenStreetMap contributors".
- A card per place: name in English and Hindi, a score bar, and matches, conflicts and unknowns in different colours **and** with different icons.
- Clicking a card moves the map, and clicking a marker highlights the card.
- Always write "possible match".

**Done when:** a stranger can explain why the first result is first.

### M4. Re-ranking
- Changing a clue or rejecting a place searches again and updates the list.
- Show places moving up or down. This is the best moment in the demo.

**Done when:** one change updates the list without reloading the page.

### M5. Clue file and safety
- A page to print or save as PDF: the story, the clues, the possible places, the date and the limits.
- Helplines and safety text from PROJECT.md, section 12.
- Check every screen on a phone.

**Done when:** a social worker could read the page without having seen the app.

### M6. Video
- Follow the outline in PROJECT.md, section 14. Chandrani reads the technical part.
- Record the screen first and the voice afterwards.
- Use a new story in the demo, not Saroo's.

**Done when:** it is under 3 minutes and plays in a private window.

## Checkpoints

**1:00 PM, 15 minutes.** Each show your half working on its own.
- Chandrani: a hand-written clue list gives ten places.
- Maithily: a story becomes a clue list on screen.
- If either is not working, cut scope now, using the list below.

**4:00 PM, connect.** One real story goes all the way from typing to map. Fix this before anything else.

**6:30 PM, stop building.** Only fix things that are broken.

## If we run late, cut in this order

1. Animation when places move
2. Follow-up question
3. PDF styling (keep plain text)
4. Villages (keep towns and stations)
5. Some test stories (10 honest ones are better than none)

**Never cut:** the live link, the reasons on each card, the comparison with simpler methods, the video.

## Working together

- Work on your own branch and merge at each checkpoint. Keep `main` working.
- Commit at least every hour.
- Stuck for 30 minutes? Tell the other person.
- Changing the data format? Tell the other person first, then update section 7.
- Keep `.env` and map downloads out of Git. Test answers stay out until C6 is done.

## Start here

```bash
mkdir hometrace && cd hometrace     # put PROJECT.md and SPLIT.md in here
git init
mkdir -p shared data backend frontend eval
printf ".env\ndata/raw/\nnode_modules/\ndist/\n__pycache__/\n.venv/\n" > .gitignore
git add . && git commit -m "Add project plan and work split"

# Chandrani: start these before you sleep (about 520 MB in total)
mkdir -p data/raw && cd data/raw
curl -LO https://download.geofabrik.de/asia/india/central-zone-latest.osm.pbf
curl -LO https://download.geofabrik.de/asia/india/western-zone-latest.osm.pbf
```
