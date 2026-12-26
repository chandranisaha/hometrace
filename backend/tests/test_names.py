import pytest
from rapidfuzz.distance import JaroWinkler

from names import (CLOSE, ENDING_SHARE, NameIndex, clean, romanize, similarity, sound_key,
                   split_ending, spoken)


def slow_distance(a, b):
    """The plain version from PROJECT.md, to check the fast one against."""
    d = [[i + j if i * j == 0 else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            x, y = a[i - 1], b[j - 1]
            swap = 0 if x == y else 0.4 if frozenset((x, y)) in CLOSE else 1
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + swap)
    return d[-1][-1]


def slow_compare(heard, real):
    a, b = sound_key(heard), sound_key(real)
    sound = 1 - slow_distance(a, b) / max(len(a), len(b), 1)
    return 0.6 * sound + 0.4 * max(JaroWinkler.similarity(heard, real),
                                   JaroWinkler.similarity(spoken(heard), spoken(real)))


def slow_similarity(heard, real):
    heard, real = clean(heard), clean(real)
    whole = slow_compare(heard, real)
    (stem, ending), (real_stem, real_ending) = split_ending(heard), split_ending(real)
    if ending and ending == real_ending:
        rest = slow_compare(stem, real_stem)
        return min(whole, ENDING_SHARE * whole + (1 - ENDING_SHARE) * rest)
    return whole


NAMES = ["Burhanpur", "Khandwa", "Ganesh Talai", "Bhopal", "Berasia", "Pune", "Itarsi Junction",
         "Chhindwara", "Nagpur", "Oh", "Jabalpur", "Wardha"]


@pytest.mark.parametrize("heard", ["Berampur", "Ginestlay", "Kandva", "Bopal", "Poona", "Rampur", "x"])
def test_fast_matches_slow(heard):
    fast = NameIndex([[n] for n in NAMES]).similarity(heard)
    for value, real in zip(fast, NAMES):
        assert value == pytest.approx(slow_similarity(heard, real), abs=1e-5)


def test_best_of_several_names():
    index = NameIndex([["Mumbai", "Bombay"], ["Pune"]])
    assert index.similarity("Bombay")[0] == pytest.approx(1)
    assert index.best_name("Bombay", 0) == "Bombay"


@pytest.mark.parametrize("hindi, english", [
    ("खंडवा", "Khandwa"), ("बुरहानपुर", "Burhanpur"), ("पुणे", "Pune"), ("भोपाल", "Bhopal")])
def test_hindi_script(hindi, english):
    assert sound_key(hindi) == sound_key(english), romanize(hindi)
    assert similarity(hindi, english) > 0.9


def test_spellings_that_sound_the_same():
    assert similarity("Mau", "Mhow") == pytest.approx(1)


def test_a_shared_ending_says_little():
    assert similarity("Billa Nagar", "Birlanagar") > similarity("Billa Nagar", "Vithal Nagar") + 0.1
    assert similarity("Shivaji Nagar", "Shivaji Nagar") == pytest.approx(1)


def test_nothing_to_match():
    assert similarity("123", "Pune") == 0


def test_exact_spelling():
    index = NameIndex([["Mau"], ["Dr. Ambedkar Nagar", "Mhow"], ["Pune"]])
    assert index.spelled("Mhow").tolist() == [False, True, False]
