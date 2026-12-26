# First test run: 8 stories

Run on 27 December 2026 with the scoring from commit `da76cda` and Gemma 4 31B. Nothing was tuned on these stories before this run.

| Method | Right place first | In the top ten |
|---|---|---|
| Plain spelling | 0 of 8 | 3 of 8 |
| Asking the AI | 2 of 8 | 4 of 8 |
| HomeTrace | 0 of 8 | 2 of 8 |

**HomeTrace did worse than asking the AI.** Only one of its two hits (s1) is a real one; s8 is luck.

**These are now practice stories.** We have seen the answers, so a better score on them after changes is not proof. The final table needs new stories, and the README should also show this first run.

The facts come from seven published memoirs and one news report. The wording and the misheard spellings are ours, written with AI help.

## Rank of the right place

| Story | Answer | Plain spelling | Asking the AI | HomeTrace |
|---|---|---|---|---|
| s1 | Tarasawanga, Ashti taluka, Wardha | 10 | not found | 2 |
| s2 | Birlanagar, Gwalior | not found | 2 | not found |
| s3 | Nagpur | not found | 1 | not found |
| s4 | Jabalpur | not found | 1 | not found |
| s5 | Achra (Achara), Malvan taluka, Sindhudurg | 6 | not found | not found |
| s6 | Kamat, Roha taluka, Raigad (placed at neighbouring Kudli; approximate) | not found | not found | not found |
| s7 | Mhow (Dr. Ambedkar Nagar), Indore | not found | 2 | not found |
| s8 | Mama Bhanja hills, Thane | 2 | not found | 3 |

## What to fix

**Scoring (Chandrani)**

1. A place mentioned with no journey time should not pull home towards it so strongly (s5).
2. Match names that sound alike but are spelled differently, such as "ow" and "au" (s7).
3. A shared ending such as Nagar, Pur or Gaon should count for less than the rest of the name (s2).

**Reading the story (Maithily)**

4. Invented landmarks. Fixed: code now checks that the quote has a word for the landmark, otherwise it becomes a note. The results below are from before this fix.

**Both, because they change the shared format**

5. Distances in km, for example an optional `km` on a travel clue (s3).
6. Names of rivers and lakes (s4, s6).
7. Let the AI suggest places, then check each one against the map. A quick trial merged our list with the AI's saved guesses (reciprocal rank fusion, k = 60). It put 5 of 8 in the top ten, against 2 for us and 4 for the AI alone, but none came first. That is on these same 8 stories, so it is a hint and not a result.

## Story by story

### s1: Tarasawanga, Ashti taluka, Wardha

> Garmi ki chhutti mein main dada ke gaon jaata tha. Naam kuch Tarsanga jaisa tha. Dada ke khet mein moongfali hoti thi aur khet ke beech mein ek machan tha. Din bhar moongfali ke paudhe ukhaadne ke ek do rupaye milte the. Mangalwar ko bazaar lagta tha, dada mujhe kandhe par bitha kar le jaate the, wahan machhli aur jalebi milti thi. Khet mein hum jowar ki bhakri aur jhunka khaate the. Ek kutta tha jo bandaron ko bhagata tha.

**What went wrong or right:** Works. The half-remembered village name finds the right village. The AI alone misses it.

**Our top five:** Talsangi (18 points, 520 km away); Tarasawang (17 points, 0 km away); Fursungi (17 points, 549 km away); Tadashinhal (17 points, 732 km away); Hattursang (16 points, 501 km away)

**The AI's top five:** Tarsanga; Tarsali; Tarsana; Tarasa; Tarsali

<details><summary>Clues used</summary>

```json
[
 {
  "id": "c1",
  "type": "name",
  "value": "Tarsanga",
  "role": "home",
  "kind": "village",
  "certainty": "unsure",
  "quote": "Naam kuch Tarsanga jaisa tha"
 },
 {
  "id": "c2",
  "type": "note",
  "value": "Grandfather had peanut crops in the field",
  "certainty": "sure",
  "quote": "Dada ke khet mein moongfali hoti thi"
 },
 {
  "id": "c3",
  "type": "note",
  "value": "Earned one or two rupees for pulling out peanut plants",
  "certainty": "sure",
  "quote": "moongfali ke paudhe ukhaadne ke ek do rupaye milte the"
 },
 {
  "id": "c4",
  "type": "landmark",
  "value": "market",
  "certainty": "sure",
  "quote": "Mangalwar ko bazaar lagta tha"
 },
 {
  "id": "c5",
  "type": "note",
  "value": "Fish and jalebi were sold at the market",
  "certainty": "sure",
  "quote": "wahan machhli aur jalebi milti thi"
 },
 {
  "id": "c6",
  "type": "note",
  "value": "Ate jowar bhakri and jhunka in the fields",
  "certainty": "sure",
  "quote": "Khet mein hum jowar ki bhakri aur jhunka khaate the"
 },
 {
  "id": "c7",
  "type": "note",
  "value": "There was a dog that chased away monkeys",
  "certainty": "sure",
  "quote": "Ek kutta tha jo bandaron ko bhagata tha"
 }
]
```
</details>

### s2: Birlanagar, Gwalior

> We lived in a colony that belonged to the cloth mill. I think it was called Billa Nagar. There were two big mills. My father went to the mill at six in the morning and came home at six in the evening. From the city you could see a big fort. There was a cinema near our house, Ashok Talkies. Hajira was close by. We had lemon, banana and papaya trees in the garden, and at Durga Puja they showed films on a cloth in the open field.

**What went wrong or right:** "Billa Nagar" pulls in every "... Nagar", almost all about 960 km away. The colony is not on our map. "Hajira" (a real area of Gwalior) did not win.

**Our top five:** Vithal Nagar (57 points, 963 km away); Gopal Nagar (56 points, 973 km away); Bhatiya Nagar (56 points, 969 km away); Milat Nagar (56 points, 960 km away); Sabale Nagar (56 points, 964 km away)

**The AI's top five:** Indore; Gwalior; Jabalpur; Nagpur; Mumbai

<details><summary>Clues used</summary>

```json
[
 {
  "id": "c1",
  "type": "note",
  "value": "Lived in a cloth mill colony",
  "certainty": "sure",
  "quote": "lived in a colony that belonged to the cloth mill"
 },
 {
  "id": "c2",
  "type": "name",
  "value": "Billa Nagar",
  "role": "home",
  "kind": "neighbourhood",
  "certainty": "unsure",
  "quote": "I think it was called Billa Nagar"
 },
 {
  "id": "c3",
  "type": "note",
  "value": "Two big mills in the area",
  "certainty": "sure",
  "quote": "There were two big mills"
 },
 {
  "id": "c4",
  "type": "landmark",
  "value": "fort",
  "certainty": "sure",
  "quote": "you could see a big fort"
 },
 {
  "id": "c5",
  "type": "landmark",
  "value": "cinema",
  "certainty": "sure",
  "quote": "There was a cinema near our house, Ashok Talkies"
 },
 {
  "id": "c6",
  "type": "note",
  "value": "Cinema name was Ashok Talkies",
  "certainty": "sure",
  "quote": "Ashok Talkies"
 },
 {
  "id": "c7",
  "type": "name",
  "value": "Hajira",
  "role": "other_place",
  "kind": "unknown",
  "certainty": "sure",
  "quote": "Hajira was close by"
 },
 {
  "id": "c8",
  "type": "note",
  "value": "Garden had lemon, banana and papaya trees",
  "certainty": "sure",
  "quote": "lemon, banana and papaya trees in the garden"
 },
 {
  "id": "c9",
  "type": "note",
  "value": "Films shown on cloth in open field during Durga Puja",
  "certainty": "sure",
  "quote": "at Durga Puja they showed films on a cloth"
 }
]
```
</details>

### s3: Nagpur

> I don't remember what our city was called. My father was a teacher. He taught in a village school at a place called Khapa, and I think it was about forty kilometres from our house. He went everywhere on his bicycle. There was a big cricket ground and it was special if they let us play on it. The students at my school built their own swimming pool. On weekends my father and his friends took us to the forest.

**What went wrong or right:** The city's name is not remembered. "About forty kilometres" is lost, because a travel clue only holds hours. The "station" clue is wrong: the quote is "big cricket ground".

**Our top five:** Jabalpur (41 points, 241 km away); Betul (41 points, 149 km away); Sausar (41 points, 64 km away); Multai (41 points, 110 km away); Amla (41 points, 132 km away)

**The AI's top five:** Nagpur; Amravati; Wardha; Betul; Akola

<details><summary>Clues used</summary>

```json
[
 {
  "id": "c1",
  "type": "note",
  "value": "Father was a teacher",
  "certainty": "sure",
  "quote": "My father was a teacher"
 },
 {
  "id": "c2",
  "type": "name",
  "value": "Khapa",
  "role": "other_place",
  "kind": "village",
  "certainty": "sure",
  "quote": "at a place called Khapa"
 },
 {
  "id": "c3",
  "type": "note",
  "value": "Home was about 40km from Khapa",
  "certainty": "sure",
  "quote": "about forty kilometres from our house"
 },
 {
  "id": "c4",
  "type": "note",
  "value": "Father travelled by bicycle",
  "certainty": "sure",
  "quote": "He went everywhere on his bicycle"
 },
 {
  "id": "c5",
  "type": "landmark",
  "value": "station",
  "certainty": "sure",
  "quote": "big cricket ground"
 },
 {
  "id": "c6",
  "type": "note",
  "value": "Visited the forest on weekends",
  "certainty": "sure",
  "quote": "took us to the forest"
 }
]
```
</details>

### s4: Jabalpur

> My father was in the police. He looked after the wireless. My first school was in a place called Hava Bag. We had a pet deer. For picnics we went to the white marble rocks, and sometimes to a big tank called Paryat. The grown-ups went to a club that had the same name as the river, Narbada. I was very small and nobody told me the name of the city.

**What went wrong or right:** The city's name is not remembered. "Hava Bag" is a neighbourhood and "Paryat" a reservoir. The marble rocks only became a note.

**Our top five:** Akyabika (61 points, 493 km away); Devbag (59 points, 1046 km away); Habibganj (59 points, 266 km away); Awali Kh (58 points, 967 km away); Alabad (58 points, 964 km away)

**The AI's top five:** Jabalpur; Bhopal; Indore; Gwalior; Ujjain

<details><summary>Clues used</summary>

```json
[
 {
  "id": "c1",
  "type": "note",
  "value": "Father worked in police wireless",
  "certainty": "sure",
  "quote": "My father was in the police. He looked after the wireless"
 },
 {
  "id": "c2",
  "type": "name",
  "value": "Hava Bag",
  "role": "home",
  "kind": "neighbourhood",
  "certainty": "sure",
  "quote": "My first school was in a place called Hava Bag"
 },
 {
  "id": "c3",
  "type": "note",
  "value": "Had a pet deer",
  "certainty": "sure",
  "quote": "We had a pet deer"
 },
 {
  "id": "c4",
  "type": "note",
  "value": "Visited white marble rocks for picnics",
  "certainty": "sure",
  "quote": "For picnics we went to the white marble rocks"
 },
 {
  "id": "c5",
  "type": "name",
  "value": "Paryat",
  "role": "other_place",
  "kind": "unknown",
  "certainty": "sure",
  "quote": "a big tank called Paryat"
 },
 {
  "id": "c6",
  "type": "note",
  "value": "Club shared name with Narbada river",
  "certainty": "sure",
  "quote": "a club that had the same name as the river, Narbada"
 }
]
```
</details>

### s5: Achra (Achara), Malvan taluka, Sindhudurg

> In the summer we went by road from Bombay to my grandfather's village. It was already night when we arrived. The village was Achla or something like that. There was a Ram temple high on a slope and below it coconut trees and rice fields. There was another temple nearby, and a beach. There was a small factory where women made pickles and they let me ask them questions. At night there were plays. We ate jackfruit and mangoes.

**What went wrong or right:** "We came by road from Bombay" has no journey time, so `NO_TRAVEL_KM` treats Bombay as close to home and everything we return is around Mumbai, over 300 km away. "Forest" (coconut trees) and "water tower" (rice fields) are wrong clues.

**Our top five:** Haji Ali (59 points, 316 km away); Airoli (57 points, 332 km away); Hariyali (57 points, 328 km away); Charai (56 points, 337 km away); Anjur (55 points, 338 km away)

**The AI's top five:** Alibaug; Harihareshwar; Murud-Janjira; Shrivardhan; Mangaon

<details><summary>Clues used</summary>

```json
[
 {
  "id": "c1",
  "type": "name",
  "value": "Bombay",
  "role": "other_place",
  "kind": "town",
  "certainty": "sure",
  "quote": "went by road from Bombay"
 },
 {
  "id": "c2",
  "type": "note",
  "value": "Travelled by road from Bombay to grandfather's village",
  "certainty": "sure",
  "quote": "went by road from Bombay to my grandfather's village"
 },
 {
  "id": "c3",
  "type": "name",
  "value": "Achla",
  "role": "home",
  "kind": "village",
  "certainty": "unsure",
  "quote": "The village was Achla or something like that"
 },
 {
  "id": "c4",
  "type": "landmark",
  "value": "temple",
  "certainty": "sure",
  "quote": "There was a Ram temple high on a slope"
 },
 {
  "id": "c5",
  "type": "landmark",
  "value": "forest",
  "certainty": "sure",
  "quote": "below it coconut trees"
 },
 {
  "id": "c6",
  "type": "landmark",
  "value": "water_tower",
  "certainty": "sure",
  "quote": "and rice fields"
 },
 {
  "id": "c7",
  "type": "note",
  "value": "Small pickle factory where women worked",
  "certainty": "sure",
  "quote": "small factory where women made pickles"
 },
 {
  "id": "c8",
  "type": "note",
  "value": "Nightly plays occurred in the village",
  "certainty": "sure",
  "quote": "At night there were plays"
 },
 {
  "id": "c9",
  "type": "note",
  "value": "Ate jackfruit and mangoes",
  "certainty": "sure",
  "quote": "We ate jackfruit and mangoes"
 }
]
```
</details>

### s6: Kamat, Roha taluka, Raigad (placed at neighbouring Kudli; approximate)

> गर्मी की छुट्टियों में हम दादा-दादी के गाँव में रहते थे। गाँव का नाम कामट जैसा कुछ था। पास में कुंडलिका नदी थी, वहीं मैंने तैरना सीखा। एक पहाड़ी थी जहाँ बंदर और तोते थे, और उसी तरफ़ थोड़ी दूर एक झरना था। गाँव में मारुति का मंदिर था और एक छोटा स्कूल। बाज़ार के लिए सुतारवाड़ी जाना पड़ता था। हम बैलगाड़ी से मेले में जाते थे और वहाँ कपड़े के परदे पर सिनेमा दिखाते थे।

**What went wrong or right:** The village is not on our map, so the answer is the village next to it and is approximate. "Kundalika river" is a strong clue that we do not use, because river names are only notes. "Station" is wrong: the quote is a small school.

**Our top five:** Kamadi (47 points, 572 km away); Kumthe (46 points, 63 km away); Kamthara (45 points, 961 km away); Kamthe (45 points, 52 km away); Kiat (45 points, 968 km away)

**The AI's top five:** Kamathwadi; Kamtala; Kamathpur; Kamtalavadi; Kamathgaon

<details><summary>Clues used</summary>

```json
[
 {
  "id": "c1",
  "type": "note",
  "value": "Stayed at grandparents' village during summer vacations",
  "certainty": "sure",
  "quote": "गर्मी की छुट्टियों में हम दादा-दादी के गाँव में रहते थे"
 },
 {
  "id": "c2",
  "type": "name",
  "value": "Kamat",
  "role": "home",
  "kind": "village",
  "certainty": "unsure",
  "quote": "गाँव का नाम कामट जैसा कुछ था"
 },
 {
  "id": "c3",
  "type": "landmark",
  "value": "river",
  "certainty": "sure",
  "quote": "पास में कुंडलिका नदी थी"
 },
 {
  "id": "c4",
  "type": "note",
  "value": "Learned swimming in the river",
  "certainty": "sure",
  "quote": "वहीं मैंने तैरना सीखा"
 },
 {
  "id": "c5",
  "type": "landmark",
  "value": "hill",
  "certainty": "sure",
  "quote": "एक पहाड़ी थी जहाँ बंदर और तोते थे"
 },
 {
  "id": "c6",
  "type": "note",
  "value": "Monkeys and parrots on the hill",
  "certainty": "sure",
  "quote": "बंदर और तोते थे"
 },
 {
  "id": "c7",
  "type": "landmark",
  "value": "waterfall",
  "certainty": "sure",
  "quote": "उसी तरफ़ थोड़ी दूर एक झरना था"
 },
 {
  "id": "c8",
  "type": "landmark",
  "value": "temple",
  "certainty": "sure",
  "quote": "गाँव में मारुति का मंदिर था"
 },
 {
  "id": "c9",
  "type": "landmark",
  "value": "station",
  "certainty": "sure",
  "quote": "और एक छोटा स्कूल"
 },
 {
  "id": "c10",
  "type": "name",
  "value": "Sutaravadi",
  "role": "other_place",
  "kind": "town",
  "certainty": "sure",
  "quote": "बाज़ार के लिए सुतारवाड़ी जाना पड़ता था"
 },
 {
  "id": "c11",
  "type": "note",
  "value": "Travelled to fair by bullock cart",
  "certainty": "sure",
  "quote": "हम बैलगाड़ी से मेले में जाते थे"
 },
 {
  "id": "c12",
  "type": "note",
  "value": "Cinema shown on cloth curtains at the fair",
  "certainty": "sure",
  "quote": "वहाँ कपड़े के परदे पर सिनेमा दिखाते थे"
 }
]
```
</details>

### s7: Mhow (Dr. Ambedkar Nagar), Indore

> The town was called Mau. My father worked on ships so he was away a lot. I used to walk home from church. On the way we passed the cemetery and the railway colony, and people told ghost stories about that colony. There was a cafe on the road to the station. One house had two dogs that frightened me, and someone always shouted from the window that they would not bite.

**What went wrong or right:** The map does have the old name Mhow, but "Mau" does not match it by sound, and villages really called Mau win.

**Our top five:** Mau (40 points, 506 km away); Mau (36 points, 78 km away); Mau (34 points, 343 km away); Mau (34 points, 325 km away); Mau (34 points, 215 km away)

**The AI's top five:** Mau, Uttar Pradesh; Mhow (Dr. Ambedkar Nagar), Madhya Pradesh; Mau, Maharashtra (small village/locality); Mumbai, Maharashtra; Kochi, Kerala (Port city context)

<details><summary>Clues used</summary>

```json
[
 {
  "id": "c1",
  "type": "name",
  "value": "Mau",
  "role": "home",
  "kind": "town",
  "certainty": "sure",
  "quote": "The town was called Mau"
 },
 {
  "id": "c2",
  "type": "note",
  "value": "Father worked on ships",
  "certainty": "sure",
  "quote": "My father worked on ships"
 },
 {
  "id": "c3",
  "type": "landmark",
  "value": "church",
  "certainty": "sure",
  "quote": "walk home from church"
 },
 {
  "id": "c4",
  "type": "note",
  "value": "Ghost stories associated with the railway colony",
  "certainty": "sure",
  "quote": "people told ghost stories about that colony"
 },
 {
  "id": "c5",
  "type": "note",
  "value": "Cafe located on the road to the station",
  "certainty": "sure",
  "quote": "There was a cafe on the road to the station"
 },
 {
  "id": "c6",
  "type": "note",
  "value": "House with two dogs and a person shouting from the window",
  "certainty": "sure",
  "quote": "One house had two dogs that frightened me"
 }
]
```
</details>

### s8: Mama Bhanja hills, Thane

> I was six. We were getting on a train and the station was very crowded, and I lost my mother and father. A man who caught fish looked after me in Mumbai. Later, in the children's home, I told them my place was Mama Bhanja. There was forest there.

**What went wrong or right:** Counts as found only because another town within 10 km is third. The hill itself is not in our data.

**Our top five:** Mira-Bhayander (62 points, 13 km away); Karanja (61 points, 41 km away); Mumbra (61 points, 9 km away); Shahabaj (58 points, 58 km away); Mangaon (58 points, 47 km away)

**The AI's top five:** Mhow (Dr. Ambedkar Nagar); Manmad; Mhow-Indore region; Mahabaleshwar; Matheran

<details><summary>Clues used</summary>

```json
[
 {
  "id": "c1",
  "type": "note",
  "value": "Separated from parents at a crowded train station at age six",
  "certainty": "sure",
  "quote": "I was six. We were getting on a train"
 },
 {
  "id": "c2",
  "type": "note",
  "value": "Cared for by a fisherman in Mumbai",
  "certainty": "sure",
  "quote": "A man who caught fish looked after me"
 },
 {
  "id": "c3",
  "type": "name",
  "value": "Mumbai",
  "role": "other_place",
  "kind": "town",
  "certainty": "sure",
  "quote": "looked after me in Mumbai"
 },
 {
  "id": "c4",
  "type": "name",
  "value": "Mama Bhanja",
  "role": "home",
  "kind": "village",
  "certainty": "sure",
  "quote": "my place was Mama Bhanja"
 },
 {
  "id": "c5",
  "type": "landmark",
  "value": "forest",
  "certainty": "sure",
  "quote": "There was forest there"
 }
]
```
</details>

## Answers

Save this as `eval/answers.json` to run `python eval/run.py` yourself.

```json
{
 "s1": {
  "name": "Tarasawanga, Ashti taluka, Wardha",
  "lat": 21.3134,
  "lon": 78.2691
 },
 "s2": {
  "name": "Birlanagar, Gwalior",
  "lat": 26.2339,
  "lon": 78.181
 },
 "s3": {
  "name": "Nagpur",
  "lat": 21.1458,
  "lon": 79.0882
 },
 "s4": {
  "name": "Jabalpur",
  "lat": 23.1686,
  "lon": 79.9339
 },
 "s5": {
  "name": "Achra (Achara), Malvan taluka, Sindhudurg",
  "lat": 16.2025,
  "lon": 73.446
 },
 "s6": {
  "name": "Kamat, Roha taluka, Raigad (placed at neighbouring Kudli; approximate)",
  "lat": 18.416,
  "lon": 73.31
 },
 "s7": {
  "name": "Mhow (Dr. Ambedkar Nagar), Indore",
  "lat": 22.5587,
  "lon": 75.7687
 },
 "s8": {
  "name": "Mama Bhanja hills, Thane",
  "lat": 19.2125,
  "lon": 72.9389
 }
}
```
