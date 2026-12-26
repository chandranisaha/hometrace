import pytest
from rapidfuzz.distance import JaroWinkler

from names import CLOSE, NameIndex, clean, romanize, similarity, sound_key


def slow_distance(a, b):
    """The plain version from PROJECT.md, to check the fast one against."""
    d = [[i + j if i * j == 0 else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            x, y = a[i - 1], b[j - 1]
            swap = 0 if x == y else 0.4 if frozenset((x, y)) in CLOSE else 1
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + swap)
    return d[-1][-1]


def slow_similarity(heard, real):
    a, b = sound_key(heard), sound_key(real)
    sound = 1 - slow_distance(a, b) / max(len(a), len(b), 1)
    return 0.6 * sound + 0.4 * JaroWinkler.similarity(clean(heard), clean(real))


NAMES = ["Burhanpur", "Khandwa", "Ganesh Talai", "Bhopal", "Berasia", "Pune", "Itarsi Junction",
         "Chhindwara", "Nagpur", "Oh", "Jabalpur", "Wardha"]


@pytest.mark.parametrize("heard", ["Berampur", "Ginestlay", "Kandva", "Bopal", "Poona", "x"])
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


def test_nothing_to_match():
    assert similarity("123", "Pune") == 0
