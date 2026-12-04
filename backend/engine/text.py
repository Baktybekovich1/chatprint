"""Word-level text processing: tokenizing, normalization, stopwords, emoji, laughter."""
import re
from functools import lru_cache
from pathlib import Path

import emoji
import pymorphy3

_DATA = Path(__file__).parent / "data"
_TOKEN_RE = re.compile(r"[^\W\d_]+")
_KY_LETTERS = frozenset("ңөү")
_LATIN_RE = re.compile(r"^[a-z]+$")

morph = pymorphy3.MorphAnalyzer()


def _read_words(name: str) -> frozenset[str]:
    return frozenset((_DATA / name).read_text(encoding="utf-8").split())


_RAW_STOPWORDS = (
    _read_words("stopwords_ru.txt")
    | _read_words("stopwords_en.txt")
    | _read_words("stopwords_ky.txt")
)
# Common Kyrgyz words without ң/ө/ү; they bypass Russian lemmatization
# (pymorphy3 would turn e.g. "салам" into "сало").
KY_COMMON = _read_words("ky_common.txt")

LAUGH_RE = re.compile(
    r"(?:а?х[аеи]){2,}|(?<![^\W\d_])(?:ах){2,}|ха{2,}|\b(?:lol|lmao|kek)\b|(?:ha){2,}|😂|🤣|\){3,}",
    re.IGNORECASE,
)


def tokenize(text: str) -> list[str]:
    return [w for w in (m.lower() for m in _TOKEN_RE.findall(text)) if len(w) >= 2]


def _english(word: str) -> str:
    if word.endswith("'s"):
        word = word[:-2]
    if word.endswith("ing") and len(word) - 3 >= 3:
        return word[:-3]
    if word.endswith("s") and not word.endswith("ss") and len(word) - 1 >= 3:
        return word[:-1]
    return word


@lru_cache(maxsize=200_000)
def normalize_word(word: str) -> str:
    if _KY_LETTERS.intersection(word) or word in KY_COMMON:
        return word
    if _LATIN_RE.match(word):
        return _english(word)
    if morph.word_is_known(word):
        return morph.parse(word)[0].normal_form.replace("ё", "е")
    return word


# Stopwords are checked after normalization, so include normalized forms too
# (e.g. "this" -> "thi", "does" -> "doe").
STOPWORDS = _RAW_STOPWORDS | frozenset(normalize_word(w) for w in _RAW_STOPWORDS)


def lemmas(text: str) -> tuple[str, ...]:
    return tuple(normalize_word(w) for w in tokenize(text))


def is_stop(lemma: str) -> bool:
    return lemma in STOPWORDS


def extract_emoji(text: str) -> list[str]:
    return [e["emoji"] for e in emoji.emoji_list(text)]


def is_laugh(text: str) -> bool:
    return bool(LAUGH_RE.search(text))
