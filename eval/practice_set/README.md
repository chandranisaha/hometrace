# Practice stories, second set

Four stories for testing changes. **They are not the final test**, so their scores are not proof that HomeTrace works. The facts come from published childhood memoirs. The wording and the misspelled names are ours, written with AI help.

Run them without the AI model (its replies are saved here):

    python eval/run.py --folder eval/practice_set

Rank of the right place, with `gemma4:31b`:

| Story | Right place | Plain spelling | Asking the AI | Old scoring (`da76cda`) | New, clues only (`9742d44`) | New, with suggestions |
|---|---|---|---|---|---|---|
| p1 | Kankar, Vidisha | 9 | 4 | 1 | 2 | 2 |
| p2 | Pinguli, Sindhudurg | 1 | 1 | 1 | 1 | 1 |
| p3 | Vengurla, Sindhudurg | not found | 1 | not found | not found | 2 |
| p4 | Otur, Pune | not found | 1 | 1 | 1 | 1 |

In p3 the child does not know the town's name. They only say a bus went to Kudal and another stopped at Lanja. The suggestions fixed it. p1 dropped from first to second with the new scoring.

On the first eight stories (also practice now), HomeTrace went from 2 to 5 in the top ten, and from 0 to 2 first. Suggestions are not all gain there: s1 went from 2nd to 4th, s7 from 2nd to 3rd, and s8 from 6th to not found.

What `suggest()` returned:

- p1: Kakar, Kurwai, Sagar, Gunina, Ashapur, Guna, Vidisha, Raisen, Morena, Shivpuri (all Madhya Pradesh)
- p2: Kudal, Pinguli, Vengurla, Sawantwadi, Sindhudurg, Malvan, Kankavli, Chiplun, Ratnagiri, Kolhapur (all Maharashtra)
- p3: Vengurla, Malvan, Kudal, Sawantwadi, Sindhudurg, Devgad, Ratnagiri, Chiplun, Kanagana, Kankavli (all Maharashtra)
- p4: Otur, Madh, Junnar, Aleph, Narayangaon, Ambavane, Khed, Chakan, Shirur, Pune (all Maharashtra)

Seven more stories are kept outside the repo for the final test. They have not been run. The 11 stories were written first and then split by a random draw. They stay closed until the scoring is frozen.
