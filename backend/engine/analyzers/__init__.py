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
from engine.analyzers import volume, initiative, response  # noqa: E402

BASE_ANALYZERS: dict[str, Callable[[Context], dict]] = {
    "volume": volume.analyze,
    "initiative": initiative.analyze,
    "response": response.analyze,
}
