"""Match a half-remembered name against real place names by sound and spelling."""
import re
import unicodedata
from functools import lru_cache

import numpy as np
from rapidfuzz.distance import JaroWinkler
from rapidfuzz.process import cdist

NOISE = r"\b(jn|junction|road|rd|halt|city|cantt|town)\b"
ENDINGS = ("nagar", "pur", "pura", "gaon", "gav", "gao", "garh", "gad", "abad", "wadi", "vadi",
           "wada", "vada", "ganj", "khurd", "kalan", "budruk", "kheda", "khedi", "khera", "kheri")
ENDING_SHARE = 0.25  # how much of the match an ending that both names share can earn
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


def spoken(s):
    """One spelling for sounds that are written in several ways: Mhow and Mau are both "mau"."""
    s = re.sub(r"(?<=[a-z])[ao]w(?![aeiou])", "au", clean(s))
    for a, b in SOUNDS:
        s = s.replace(a, b)
    return re.sub(r"(.)\1+", r"\1", s.replace("h", "").replace("y", ""))


def split_ending(s):
    """"billanagar" -> ("billa", "nagar"). No ending if too little of the name would be left."""
    ending = max((e for e in ENDINGS if s.endswith(e) and len(s) - len(e) >= 3),
                 key=len, default="")
    return s[:len(s) - len(ending)], ending


def sound_key(s):
    s = spoken(s)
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

        cleaned, self.to_cleaned = np.unique([clean(name) for name in self.names],
                                             return_inverse=True)
        split = [split_ending(c) for c in cleaned.tolist()]
        self.endings = np.array([ending for _, ending in split])
        # Whole names first, then the same names without their endings.
        self.cleaned = cleaned.tolist() + [stem for stem, _ in split]
        self.spoken = [spoken(c) for c in self.cleaned]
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

    def _compare(self, heard, part):
        """Similarity of one cleaned name with the whole names or the ones without endings."""
        spelling = np.maximum(*(
            cdist([mine], theirs[part], scorer=JaroWinkler.similarity, dtype=np.float32)[0]
            for mine, theirs in ((heard, self.cleaned), (spoken(heard), self.spoken))))
        return 0.6 * self._sound(sound_key(heard))[self.to_key[part]] + 0.4 * spelling

    def _compute(self, heard):
        heard = clean(heard)
        if not heard:
            return np.zeros(len(self.names), dtype=np.float32)
        count = len(self.endings)
        same = self._compare(heard, slice(0, count))
        stem, ending = split_ending(heard)
        if ending:
            # Hundreds of places end in Nagar or Pur, so sharing that says little.
            rest = self._compare(stem, slice(count, None))
            mixed = ENDING_SHARE * same + (1 - ENDING_SHARE) * rest
            same = np.where(self.endings == ending, np.minimum(same, mixed), same)
        return same[self.to_cleaned]

    def similarity(self, heard):
        """Best similarity (0 to 1) for each place, over all the names it has."""
        return np.maximum.reduceat(self._scores(heard), self.starts)

    def spelled(self, name):
        """Which places have a name with exactly this spelling."""
        same = np.array(self.cleaned[:len(self.endings)]) == clean(name)
        return np.logical_or.reduceat(same[self.to_cleaned], self.starts)

    def best_name(self, heard, place):
        start, end = self.starts[place], self.ends[place]
        return self.names[start + int(np.argmax(self._scores(heard)[start:end]))]


def similarity(heard, real):
    return float(NameIndex([[real]]).similarity(heard)[0])
