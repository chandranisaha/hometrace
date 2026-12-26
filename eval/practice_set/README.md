# Practice stories, second set

Four stories for testing changes. **They are not the final test**, so their scores are not proof that HomeTrace works. The facts come from published childhood memoirs. The wording and the misspelled names are ours, written with AI help.

Run them without the AI model (its replies are saved here):

    python eval/run.py --folder eval/practice_set

Rank of the right place, with the scoring from `da76cda` and `gemma4:31b`:

| Story | Right place | Plain spelling | Asking the AI | HomeTrace |
|---|---|---|---|---|
| p1 | Kankar, Vidisha | 9 | 4 | 1 |
| p2 | Pinguli, Sindhudurg | 1 | 1 | 1 |
| p3 | Vengurla, Sindhudurg | not found | 1 | not found |
| p4 | Otur, Pune | not found | 1 | 1 |

p3 is the one to look at. The child does not know the town's name, and only says a bus went to Kudal and another stopped at Lanja. `suggest()` in `backend/llm.py` puts Vengurla first, so this story should improve once the search accepts AI suggestions.

What `suggest()` returned:

- p1: Kakar, Kurwai, Sagar, Gunina, Ashapur, Guna, Vidisha, Raisen, Morena, Shivpuri (all Madhya Pradesh)
- p2: Kudal, Pinguli, Vengurla, Sawantwadi, Sindhudurg, Malvan, Kankavli, Chiplun, Ratnagiri, Kolhapur (all Maharashtra)
- p3: Vengurla, Malvan, Kudal, Sawantwadi, Sindhudurg, Devgad, Ratnagiri, Chiplun, Kanagana, Kankavli (all Maharashtra)
- p4: Otur, Madh, Junnar, Aleph, Narayangaon, Ambavane, Khed, Chakan, Shirur, Pune (all Maharashtra)

Seven more stories are kept outside the repo for the final test. They have not been run. The 11 stories were written first and then split by a random draw. They stay closed until the scoring is frozen.
