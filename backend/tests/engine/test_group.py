from engine import run_all
from engine.group import SHOWN_LIMIT
from tests.engine.factory import A, B, at, chat, msg


def who(pid: str, name: str, ts: str, text: str = "x", **extra) -> dict:
    return dict(msg(A, ts, text, **extra), from_id=pid, **{"from": name})


def group(n_people: int, per_person=lambda i: i + 1) -> list[dict]:
    """Person i writes per_person(i) messages; persons appear in id order."""
    ms, t = [], 0
    for i in range(n_people):
        for _ in range(per_person(i)):
            ms.append(who(f"u{i}", f"P{i}", at(t)))
            t += 1
    return ms


def test_pair_report_is_unchanged():
    r = run_all(chat([msg(A, at(i), "a") for i in range(6)] + [msg(B, at(10 + i), "b") for i in range(9)]))
    assert r["meta"]["kind"] == "pair" and r["meta"]["participants_total"] == 2
    assert [p["id"] for p in r["meta"]["participants"]] == [A, B]  # first appearance, not by volume
    assert "interactions" not in r["sections"]


def test_group_participants_sorted_by_messages():
    r = run_all(chat(group(3, lambda i: i + 4), chat_type="private_supergroup"))
    meta = r["meta"]
    assert meta["kind"] == "group" and meta["participants_total"] == 3
    assert [p["id"] for p in meta["participants"]] == ["u2", "u1", "u0"]
    assert meta["message_count"] == 15


def test_big_group_is_trimmed_to_most_active():
    n = SHOWN_LIMIT + 3
    r = run_all(chat(group(n), chat_type="private_supergroup"))
    shown = {p["id"] for p in r["meta"]["participants"]}
    assert len(shown) == SHOWN_LIMIT and r["meta"]["participants_total"] == n
    assert shown == {f"u{i}" for i in range(3, n)}
    assert r["meta"]["message_count"] == sum(range(1, n + 1))  # totals still count everybody
    s = r["sections"]
    assert set(s["volume"]["messages"]) == shown
    assert all(set(v) <= shown for v in s["activity"]["monthly"].values())
    assert all(a["winner"] in shown | {None} for a in s["awards"])
    assert all(c["origin"] in shown and c["adopter"] in shown for c in s["contagious"])
    assert s["dynamics"]["first_message"]["by"] is None  # u0 wrote first and is not shown


def test_interactions_matrix():
    m1 = who("u1", "P1", at(0), "привет")
    ms = [m1,
          dict(who("u2", "P2", at(1), "ответ"), reply_to_message_id=1),
          dict(who("u3", "P3", at(2), "и я"), reply_to_message_id=1,
               reactions=[{"type": "emoji", "emoji": "😂", "count": 2, "recent": [
                   {"from": "P1", "from_id": "u1", "date": at(3)}, {"from": "P2", "from_id": "u2", "date": at(3)}]}]),
          *[who("u1", "P1", at(10 + i)) for i in range(10)]]
    r = run_all(chat(ms, chat_type="private_group"))
    it = r["sections"]["interactions"]
    assert it["replies"] == {"u2": {"u1": 1}, "u3": {"u1": 1}}
    assert it["reactions"] == {"u1": {"u3": 1}, "u2": {"u3": 1}}


def test_trim_nulls_hidden_refs():
    from engine.group import trim
    data = {"pauses": [{"days": 4, "returned_by": "x"}, {"days": 3, "returned_by": "a"}],
            "first_message": {"by": "x"}, "contagious": [{"origin": "a", "adopter": "x"}]}
    out = trim(data, {"a", "x"}, {"a"})
    assert out == {"pauses": [{"days": 4, "returned_by": None}, {"days": 3, "returned_by": "a"}],
                   "first_message": {"by": None}, "contagious": []}


def test_group_contagion_needs_an_active_adopter():
    from engine.analyzers import contagious
    from engine.context import build_context
    from datetime import datetime, timedelta
    base = datetime(2024, 1, 1, 9)
    ts = lambda d, i=0: (base + timedelta(days=d, minutes=i)).isoformat()
    ms = [who("u1", "P1", ts(0, i), "кринж") for i in range(5)]
    ms += [who("u3", "P3", ts(1, i), "обычный текст") for i in range(120)]  # active, no slang yet
    ms += [who("u3", "P3", ts(10, i), "кринж") for i in range(6)]          # picks it up
    ms += [who("u2", "P2", ts(10, 200 + i), "кринж") for i in range(6)]    # quiet member, first ever messages
    res = contagious.analyze(build_context(chat(ms, chat_type="private_group")))
    assert [(r["word"], r["origin"], r["adopter"]) for r in res] == [("кринж", "u1", "u3")]
