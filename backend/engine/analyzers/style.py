"""Section `style`: caps, exclamations, ellipsis, trailing brackets, edited messages."""
from engine.analyzers import per_pid
from engine.context import Context


def _is_caps(text: str) -> bool:
    letters = [ch for ch in text if ch.isalpha()]
    return len(letters) >= 3 and all(ch.isupper() for ch in letters)


def analyze(ctx: Context) -> dict:
    caps, exclaim, ellipsis, brackets, edited = (per_pid(ctx) for _ in range(5))
    for m in ctx.chat.messages:
        t, p = m.text, m.author
        caps[p] += _is_caps(t)
        exclaim[p] += "!!" in t
        ellipsis[p] += "..." in t or "…" in t
        brackets[p] += t.rstrip().endswith((")", "("))
        edited[p] += bool(m.edited)
    return {"caps": caps, "exclaim": exclaim, "ellipsis": ellipsis,
            "brackets": brackets, "edited": edited}
