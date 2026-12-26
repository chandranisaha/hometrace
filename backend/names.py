"""Match a half-remembered name against real place names by sound and spelling."""
import re
import unicodedata
from functools import lru_cache

import numpy as np
from rapidfuzz.distance import JaroWinkler
from rapidfuzz.process import cdist

NOISE = r"\b(jn|junction|road|rd|halt|city|cantt|town)\b"
SOUNDS = [("chh", "c"), ("ch", "c"), ("bh", "b"), ("ph", "f"), ("th", "t"),
          ("dh", "d"), ("kh", "k"), ("gh", "g"), ("jh", "j"), ("sh", "s"),
          ("w", "v"), ("z", "j"), ("q", "k"), ("x", "ks")]
CLOSE = {frozenset(p) for p in ("mn", "bv", "bp", "td", "kg", "sj", "rl", "cs", "dr", "fp", "cj")}

CONSONANTS = dict(zip(
    "कखगघङचछजझञटठडढणतथदधनपफबभमयरलळवशषसह",
    "k kh g gh n ch chh j jh n t th d dh n t th d dh n p ph b bh m y r l l v sh sh s h".split()))
VOWELS = dict(zip("अआइईउऊऋएऐओऔऑऍ", "a a i i u u ri e ai o au o e".split()))
SIGNS = dict(zip("ािीुूृेैोौॉॅ", "a i i u u ri e ai o au o e".split()))
NUKTA = {"ड": "r", "ढ": "rh", "ज": "z", "फ": "f"}


def has_hindi(s):
    return any("\u0900" <= ch <= "\u097f" for ch in s)


def romanize(s):
    """Hindi or Marathi script to plain English letters. Rough, but enough to compare sounds."""
    s = unicodedata.normalize("NFD", s)
    out, i = [], 0
    while i < len(s):
        ch = s[i]
        i += 1
        if ch in CONSONANTS:
            letters = CONSONANTS[ch]
            if s[i:i + 1] == "\u093c":
                letters = NUKTA.get(ch, letters)
                i += 1
            following = s[i:i + 1]
            if following == "\u094d":
                i += 1
            elif following in SIGNS and following:
                letters += SIGNS[following]
                i += 1
            elif following and "\u0900" <= following <= "\u097f":
                letters += "a"  # the unwritten vowel; silent at the end of a word
            out.append(letters)
        elif ch in VOWELS:
            out.append(VOWELS[ch])
        elif ch in "\u0901\u0902":
            out.append("n")
        elif not "\u0900" <= ch <= "\u097f":
            out.append(ch)
    return "".join(out)


def to_english(s):
    """Plain English letters: Hindi script is spelled out and accents are dropped."""
    s = unicodedata.normalize("NFKD", romanize(s))
    return "".join(ch for ch in s if not unicodedata.combining(ch))


def clean(s):
    return re.sub(r"[^a-z]", "", re.sub(NOISE, "", to_english(s).lower()))


def sound_key(s):
    s = clean(s)
    for a, b in SOUNDS:
        s = s.replace(a, b)
    s = re.sub(r"(.)\1+", r"\1", s.replace("h", "").replace("y", ""))
    return s[:1] + re.sub("[aeiou]", "", s[1:])


COST = np.ones((128, 128), dtype=np.float32)
np.fill_diagonal(COST, 0)
for _pair in CLOSE:
    _a, _b = map(ord, _pair)
    COST[_a, _b] = COST[_b, _a] = 0.4


class NameIndex:
    """Compares one heard name with every name of every place at once."""

    def __init__(self, names_per_place):
        self.names = [name for names in names_per_place for name in names]
        counts = np.array([len(names) for names in names_per_place])
        if not counts.all():
            raise ValueError("every place needs at least one name")
        self.starts = np.concatenate(([0], np.cumsum(counts)[:-1])).astype(int)
        self.ends = self.starts + counts

        cleaned = [clean(name) for name in self.names]
        self.cleaned, self.to_cleaned = np.unique(cleaned, return_inverse=True)
        self.cleaned = self.cleaned.tolist()
        keys, self.to_key = np.unique([sound_key(c) for c in self.cleaned], return_inverse=True)
        self.lengths = np.char.str_len(keys)
        self.letters = np.zeros((len(keys), max(self.lengths.max(), 1)), dtype=np.uint8)
        for row, key in enumerate(keys):
            self.letters[row, :len(key)] = np.frombuffer(key.encode(), dtype=np.uint8)
        self._scores = lru_cache(maxsize=256)(self._compute)

    def _sound(self, key):
        rows, width = self.letters.shape
        before = np.tile(np.arange(width + 1, dtype=np.float32)[:, None], (1, rows))
        for i, letter in enumerate(key, start=1):
            swap = COST[ord(letter)][self.letters]
            now = np.empty_like(before)
            now[0] = i
            for j in range(1, width + 1):
                now[j] = np.minimum(np.minimum(before[j], now[j - 1]) + 1,
                                    before[j - 1] + swap[:, j - 1])
            before = now
        distance = before[self.lengths, np.arange(rows)]
        return 1 - distance / np.maximum(np.maximum(self.lengths, len(key)), 1)

    def _compute(self, heard):
        if not clean(heard):
            return np.zeros(len(self.names), dtype=np.float32)
        spelling = cdist([clean(heard)], self.cleaned, scorer=JaroWinkler.similarity,
                         dtype=np.float32)[0]
        sound = self._sound(sound_key(heard))[self.to_key]
        return (0.6 * sound + 0.4 * spelling)[self.to_cleaned]

    def similarity(self, heard):
        """Best similarity (0 to 1) for each place, over all the names it has."""
        return np.maximum.reduceat(self._scores(heard), self.starts)

    def best_name(self, heard, place):
        start, end = self.starts[place], self.ends[place]
        return self.names[start + int(np.argmax(self._scores(heard)[start:end]))]


def similarity(heard, real):
    return float(NameIndex([[real]]).similarity(heard)[0])
