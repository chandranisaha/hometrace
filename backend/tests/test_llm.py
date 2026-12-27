"""Checks on the model's output, tested without calling the model.  Run: pytest backend"""

import json

import pytest

import llm

EN = ("I remember a station called Berampur. It was maybe two hours on the train from home. "
      "We played near the dam, and my mother carried stones. The hill was up behind us.")
HI = "मेरा घर बेरा घाट में था। पास में एक बड़ा झरना था। शायद एक घंटे में बस से जब्बलपुर पहुँचते थे।"


def raw(**kw):
    return {"names": [], "landmarks": [], "travel": [], "regions": [], "notes": [],
            "follow_up": "What else do you remember?", **kw}


def name(value, quote, role="other_place", kind="station"):
    return {"value": value, "role": role, "kind": kind, "certainty": "sure", "quote": quote}


def mark(value, quote):
    return {"value": value, "certainty": "sure", "quote": quote}


def travel(quote, to="", hours=2, mode="train"):
    return {"mode": mode, "hours": hours, "to_name": to, "certainty": "unsure", "quote": quote}


def test_matches_the_agreed_format():
    out = llm.check(raw(
        landmarks=[mark("dam", "We played near the dam")],
        names=[name("Berampur", "a station called Berampur")],
        travel=[travel("maybe two hours on the train from home", "Berampur")],
        notes=[mark("Mother carried stones", "my mother carried stones")],
    ), EN)
    assert out["clues"] == [
        {"id": "c1", "type": "name", "value": "Berampur", "role": "other_place", "kind": "station",
         "certainty": "sure", "quote": "a station called Berampur"},
        {"id": "c2", "type": "travel", "mode": "train", "hours": 2, "from_clue": "c1",
         "certainty": "unsure", "quote": "maybe two hours on the train from home"},
        {"id": "c3", "type": "landmark", "value": "dam", "certainty": "sure", "quote": "We played near the dam"},
        {"id": "c4", "type": "note", "value": "Mother carried stones", "certainty": "sure",
         "quote": "my mother carried stones"},
    ]


@pytest.mark.parametrize("quote,found", [
    ("a station called Berampur", "a station called Berampur"),
    ("A  STATION called\nberampur.", "a station called Berampur"),
    ("a station named Berampur", None),
    ("the dam", "the dam"),
    ("he dam", None),
    ("", None),
    ("...", None),
])
def test_quotes_must_be_in_the_story(quote, found):
    hit = llm.find_quote(quote, EN)
    assert (hit and hit[1]) == found


def test_hindi_quote_comes_back_exactly():
    assert llm.find_quote("एक बड़ा झरना था", HI)[1] == "एक बड़ा झरना था"


def test_invented_clues_are_dropped():
    assert llm.check(raw(landmarks=[mark("fort", "there was a fort")]), EN)["clues"] == []


@pytest.mark.parametrize("value,quote,expected", [
    ("Berampur", "a station called Berampur", "Berampur"),
    ("Burhanpur", "a station called Berampur", "Berampur"),  # the model "corrected" it
    ("Khandwa", "a station called Berampur", None),          # the model invented it
    ("Nepa Nagar", "people said Nepanagar", "Nepa Nagar"),
    ("Jabbalpur", "बस से जब्बलपुर पहुँचते", "Jabbalpur"),
    ("Bera Ghat", "घर बेरा घाट में", "Bera Ghat"),
    ("Khandwa", "घर बेरा घाट में", None),
])
def test_names_stay_as_spoken(value, quote, expected):
    assert llm.name_as_spoken(value, quote) == expected


def test_corrected_name_still_links_to_its_journey():
    out = llm.check(raw(names=[name("Burhanpur", "a station called Berampur")],
                        travel=[travel("two hours on the train", "Burhanpur")]), EN)
    assert out["clues"][0]["value"] == "Berampur"
    assert out["clues"][1]["from_clue"] == "c1"


def test_journey_without_a_named_end_has_no_link():
    out = llm.check(raw(travel=[travel("two hours on the train")]), EN)
    assert "from_clue" not in out["clues"][0]


@pytest.mark.parametrize("value,quote,expected", [
    ("Madhya Pradesh", "it was in Madhya Pradesh", "Madhya Pradesh"),
    ("Madhya Pradesh", "somewhere in MP", "Madhya Pradesh"),
    ("Uttar Pradesh", "The hill was up behind us", None),
    ("Maharashtra", "everyone spoke Marathi", None),
    ("Maharashtra", "महाराष्ट्र में था", "Maharashtra"),
])
def test_state_must_be_named(value, quote, expected):
    assert llm.state_named(value, quote) == expected


@pytest.mark.parametrize("question", [
    "What do you remember seeing near the station?",  # they mentioned a station
    "What was around Berampur?",
    "Tell me about the way home from there, what did you pass?",
])
def test_open_questions_are_kept(question):
    assert llm.safe_question(question, EN) == question


@pytest.mark.parametrize("question", [
    "Was there a dam?",
    "Do you remember the train?",
    "What did the temple look like?",         # never mentioned
    "What do you remember about Burhanpur?",  # gives away a real place
    "What did you see, such as shops?",
    "Kya aap ko kuch yaad hai?",
    "क्या वहाँ मंदिर था?",
    "",
])
def test_leading_questions_are_replaced(question):
    assert llm.safe_question(question, EN) in llm.OPEN_QUESTIONS["en"]


def test_replacement_question_is_in_their_language():
    assert llm.safe_question("", HI) in llm.OPEN_QUESTIONS["hi"]
    assert llm.safe_question("", "Mera ghar station ke paas tha, wahan ek nadi thi") in llm.OPEN_QUESTIONS["hinglish"]


def test_our_own_questions_pass_our_own_check():
    stories = {"en": "I was small.", "hi": "मैं छोटा था।", "hinglish": "Main chhota tha aur ghar yaad hai"}
    for language, options in llm.OPEN_QUESTIONS.items():
        for q in options:
            assert llm.safe_question(q, stories[language]) == q


@pytest.mark.parametrize("story", ["", "   ", "x" * 5001])
def test_bad_input_never_reaches_the_model(story, monkeypatch):
    monkeypatch.setattr(llm, "_ask_model", lambda s: pytest.fail("called the model"))
    with pytest.raises(llm.ExtractionError):
        llm.extract(story)


class Reply:
    def __init__(self, body):
        self.body = body

    def __enter__(self):
        return self

    def __exit__(self, *_):
        pass

    def read(self, *_):
        return self.body.encode()


def ollama_says(monkeypatch, body):
    sent = {}

    def urlopen(request, timeout):
        sent.update(json.loads(request.data))
        if isinstance(body, Exception):
            raise body
        return Reply(body)

    monkeypatch.setattr(llm.urllib.request, "urlopen", urlopen)
    return sent


def test_reads_a_story_with_the_local_model(monkeypatch):
    answer = raw(landmarks=[mark("dam", "We played near the dam"), mark("river", "by the river")])
    sent = ollama_says(monkeypatch, json.dumps({"done_reason": "stop", "message": {"content": json.dumps(answer)}}))
    clues = llm.extract(EN)["clues"]
    assert [c["value"] for c in clues] == ["dam"]  # the river quote was invented
    assert sent["format"] == llm.SCHEMA and EN in sent["messages"][1]["content"]


@pytest.mark.parametrize("body", [
    ConnectionRefusedError(),
    TimeoutError(),
    "not json",
    json.dumps({"done_reason": "length", "message": {"content": "{}"}}),
    json.dumps({"done_reason": "stop", "message": {"content": '{"names": ['}}),
])
def test_ai_problems_become_a_message_for_the_user(monkeypatch, body):
    ollama_says(monkeypatch, body)
    with pytest.raises(llm.ExtractionError, match="by hand"):
        llm.extract(EN)


def test_google_can_run_the_model(monkeypatch):
    answer = raw(landmarks=[mark("dam", "We played near the dam")])
    monkeypatch.setattr(llm, "GEMINI_KEY", "test-key")
    parts = [{"text": "hmm", "thought": True}, {"text": json.dumps(answer)}]
    sent = ollama_says(monkeypatch, json.dumps({"candidates": [{"finishReason": "STOP", "content": {"parts": parts}}]}))
    assert [c["value"] for c in llm.extract(EN)["clues"]] == ["dam"]
    assert EN in sent["contents"][0]["parts"][0]["text"] and "test-key" not in json.dumps(sent)


def test_google_busy_or_refusing_the_schema(monkeypatch):
    monkeypatch.setattr(llm, "GEMINI_KEY", "test-key")
    monkeypatch.setattr(llm.time, "sleep", lambda s: None)
    answer = "```json\n" + json.dumps(raw(landmarks=[mark("dam", "We played near the dam")])) + "\n```"
    good = json.dumps({"candidates": [{"finishReason": "STOP", "content": {"parts": [{"text": answer}]}}]})
    codes, asked = [400, 503, 503, 503], []

    def urlopen(request, timeout):
        asked.append((request.full_url, "responseJsonSchema" in json.loads(request.data)["generationConfig"]))
        if codes:
            raise llm.urllib.error.HTTPError(request.full_url, codes.pop(0), "", None, None)
        return Reply(good)

    monkeypatch.setattr(llm.urllib.request, "urlopen", urlopen)
    assert [c["value"] for c in llm.extract(EN)["clues"]] == ["dam"]
    assert [schema for _, schema in asked] == [True, False, False, False, False]
    assert llm.GEMINI_SPARES[-1] in asked[-1][0] and "maxItems" not in json.dumps(llm._plain(llm.SCHEMA))


def test_a_blocked_google_answer_becomes_a_message(monkeypatch):
    monkeypatch.setattr(llm, "GEMINI_KEY", "test-key")
    ollama_says(monkeypatch, json.dumps({"candidates": []}))
    with pytest.raises(llm.ExtractionError, match="by hand"):
        llm.extract(EN)


@pytest.mark.parametrize("question,story", [
    ("उस जगह के बारे में और क्या याद है?", EN),
    ("Us jagah ke baare mein aur kya yaad hai?", EN),
    ("What else do you remember about that place?", HI),
])
def test_question_is_in_their_language(question, story):
    assert llm.safe_question(question, story) in llm.OPEN_QUESTIONS[llm.language_of(story)]


@pytest.mark.parametrize("value,quote,kept", [
    ("station", "There was a big cricket ground", False),
    ("station", "और एक छोटा स्कूल था", False),
    ("water_tower", "and rice fields", False),
    ("station", "हम स्टेशन के पास रहते थे", True),
    ("temple", "wahan ek purana mandir tha", True),
    ("waterfall", "पास में एक बड़ा झरना था", True),
    ("lake", "we washed clothes at the pond", True),
    ("water_tower", "a tall water tank", True),
])
def test_a_landmark_must_be_named(value, quote, kept):
    clues = llm.check(raw(landmarks=[mark(value, quote)]), quote)["clues"]
    assert [c["type"] for c in clues] == ["landmark" if kept else "note"]


def test_every_landmark_has_words():
    assert set(llm.LANDMARK_WORDS) == set(llm.LANDMARKS)


def test_suggestions_are_plain_names_without_repeats(monkeypatch):
    places = [{"name": n, "state": "Madhya Pradesh"} for n in ("Mhow (Dr. Ambedkar Nagar), Indore", "mhow", " ", "Bina")]
    ollama_says(monkeypatch, json.dumps({"done_reason": "stop", "message": {"content": json.dumps({"places": places})}}))
    assert [p["name"] for p in llm.suggest(EN)] == ["Mhow", "Bina"]
    assert llm.suggest("  ") == []
