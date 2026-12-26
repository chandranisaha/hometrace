# Practice stories, second set

Four stories for testing changes. **They are not the final test**, so their scores are not proof that HomeTrace works. The facts come from published childhood memoirs. The wording and the misspelled names are ours, written with AI help.

Run them without the AI model (its replies are saved here):

    python eval/run.py --folder eval/practice_set

Rank of the right place, with `gemma4:31b`:

| Story | Right place | Plain spelling | Asking the AI | Old scoring (`da76cda`) | New, clues only (`adecd48` or later) | New, with suggestions |
|---|---|---|---|---|---|---|
| p1 | Kankar, Vidisha | 9 | 4 | 1 | 2 | 2 |
| p2 | Pinguli, Sindhudurg | 1 | 1 | 1 | 1 | 1 |
| p3 | Vengurla, Sindhudurg | not found | 1 | not found | not found | 2 |
| p4 | Otur, Pune | not found | 1 | 1 | 1 | 1 |

In p3 the child does not know the town's name. They only say a bus went to Kudal and another stopped at Lanja. The suggestions fixed it.

On all 12 practice stories, HomeTrace gets 4 first and 10 in the top ten. Just asking the AI gets 5 and 8. An idea that sounds nothing like the remembered home name now earns half points. That moved s1 from 4th to 3rd, s7 from 3rd to 2nd and s8 back into the top ten (7th). p1 went from 1st to 2nd: its earlier first place was Kurwai, a town within 10 km of the right village.

What `suggest()` returned:

- p1: Kakar, Kurwai, Sagar, Gunina, Ashapur, Guna, Vidisha, Raisen, Morena, Shivpuri (all Madhya Pradesh)
- p2: Kudal, Pinguli, Vengurla, Sawantwadi, Sindhudurg, Malvan, Kankavli, Chiplun, Ratnagiri, Kolhapur (all Maharashtra)
- p3: Vengurla, Malvan, Kudal, Sawantwadi, Sindhudurg, Devgad, Ratnagiri, Chiplun, Kanagana, Kankavli (all Maharashtra)
- p4: Otur, Madh, Junnar, Aleph, Narayangaon, Ambavane, Khed, Chakan, Shirur, Pune (all Maharashtra)

Seven more stories are kept outside the repo for the final test. They have not been run. The 11 stories were written first and then split by a random draw. They stay closed until the scoring is frozen.
