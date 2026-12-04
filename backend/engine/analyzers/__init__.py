"""Analyzers: each module exposes analyze(ctx) -> section dict."""
from collections.abc import Callable
from typing import Any

from engine.context import Context


def per_pid(ctx: Context, default: Any = 0) -> dict[str, Any]:
    """Dict with every participant id. A callable default is a factory (fresh value per pid);
    other defaults are deep-copied so mutable values are never shared."""
    from copy import deepcopy
    return {p: (default() if callable(default) else deepcopy(default)) for p in ctx.pids}


# Imported at the bottom to avoid a circular import (modules import per_pid from here).
from engine.analyzers import (  # noqa: E402
    activity, affection, awards, calls, contagious, dynamics, emoji_, initiative, laughter, media,
    night, radar, reactions, records, replies, response, style, volume, words)

# Spec §6.3 order; keys are the report section keys.
BASE_ANALYZERS: dict[str, Callable[[Context], dict]] = {
    "volume": volume.analyze,
    "initiative": initiative.analyze,
    "response": response.analyze,
    "activity": activity.analyze,
    "night": night.analyze,
    "words": words.analyze,
    "contagious": contagious.analyze,
    "emoji": emoji_.analyze,
    "laughter": laughter.analyze,
    "affection": affection.analyze,
    "style": style.analyze,
    "media": media.analyze,
    "calls": calls.analyze,
    "reactions": reactions.analyze,
    "replies": replies.analyze,
    "dynamics": dynamics.analyze,
    "records": records.analyze,
}

# Derived from the finished sections: derive(sections, pids).
DERIVED_ANALYZERS: dict[str, Callable[[dict, list[str]], Any]] = {
    "awards": awards.derive,
    "radar": radar.derive,
}
