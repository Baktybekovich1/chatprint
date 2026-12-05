"""Category dictionaries: exact normalized lemmas plus prefixes (spec 6.4)."""
from engine.text import normalize_word

_RAW: dict[str, tuple[frozenset[str], tuple[str, ...]]] = {
    "love": (frozenset({"любить", "love"}), ("сүй",)),
    "miss": (frozenset({"скучать", "miss"}), ("сагын",)),
    "thanks": (
        frozenset({"спасибо", "спс", "thanks", "thx", "рахмат", "ракмат"}),
        (),
    ),
    "sorry": (frozenset({"простить", "извинить", "sorry"}), ("кечир",)),
    "tender": (
        frozenset({
            "зая", "зай", "солнце", "котик", "малыш", "родной", "любимый",
            "жаным", "кымбатым", "baby", "babe", "honey",
        }),
        (),
    ),
    # Russian obscenity roots (prefix match) and a few English words.
    "profanity": (
        frozenset(),
        ("хуй", "хуе", "хуи", "пизд", "ебат", "ебан", "ебал", "блят", "бляд", "сука", "мудак", "fuck", "shit", "bitch"),
    ),
}


# Exact sets also contain normalized forms ("thanks" -> "thank"); prefixes stay as is.
CATEGORIES: dict[str, tuple[frozenset[str], tuple[str, ...]]] = {
    name: (exact | frozenset(normalize_word(w) for w in exact), prefixes)
    for name, (exact, prefixes) in _RAW.items()
}


def matches(category: str, lemma: str) -> bool:
    exact, prefixes = CATEGORIES[category]
    return lemma in exact or (bool(prefixes) and lemma.startswith(prefixes))
