"""Category dictionaries: exact normalized lemmas plus prefixes (spec 6.4)."""

CATEGORIES: dict[str, tuple[frozenset[str], tuple[str, ...]]] = {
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
        frozenset({"fuck", "shit", "bitch"}),
        ("хуй", "хуе", "хуи", "пизд", "ебат", "ебан", "ебал", "блят", "бляд", "сука", "мудак", "fuck", "shit", "bitch"),
    ),
}


def matches(category: str, lemma: str) -> bool:
    exact, prefixes = CATEGORIES[category]
    return lemma in exact or (bool(prefixes) and lemma.startswith(prefixes))
