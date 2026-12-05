from engine.context import build_context
from engine.timeutil import day_key, median_int
from tests.engine.factory import A, B, msg, chat, at
from datetime import datetime

def test_day_key_shift():
    assert day_key(datetime(2024, 1, 2, 3, 0)) == "2024-01-01"
    assert day_key(datetime(2024, 1, 2, 5, 0)) == "2024-01-02"

def test_sessions_split_by_6h():
    ms = [msg(A, at(0)), msg(B, at(1)), msg(A, at(2)),
          msg(B, at(2 + 6 * 60)),           # exactly 6h later -> new session
          msg(A, at(2 + 6 * 60 + 5))] + [msg(B, at(2000 + i)) for i in range(5)]
    ctx = build_context(chat(ms))
    assert [(s.start, s.end) for s in ctx.sessions][:2] == [(0, 2), (3, 4)]

def test_responses():
    ms = [msg(A, at(0)), msg(B, at(3)), msg(B, at(4)), msg(A, at(10))] + [msg(A, at(1000 + i)) for i in range(6)]
    ctx = build_context(chat(ms))
    assert [s for s, _ in ctx.responses[B]] == [180]
    assert [s for s, _ in ctx.responses[A]] == [360]

def test_median():
    assert median_int([]) is None
    assert median_int([1, 2, 10]) == 2
