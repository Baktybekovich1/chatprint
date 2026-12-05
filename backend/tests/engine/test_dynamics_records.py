from engine.analyzers import dynamics, records
from engine.context import build_context
from tests.engine.factory import A, B, msg, chat, at


def ctx_of(ms):
    return build_context(chat(ms))


def test_dynamics():
    ms = [msg(A, "2024-01-01T10:00:00"), msg(B, "2024-01-01T10:05:00"), msg(A, "2024-01-01T10:06:00"),
          msg(B, "2024-01-20T10:00:00")] + [msg(A, f"2024-02-01T10:0{i}:00") for i in range(6)]
    d = dynamics.analyze(ctx_of(ms))
    assert d["balance_monthly"]["2024-01"] == {A: 0.5, B: 0.5}
    assert d["balance_monthly"]["2024-02"] == {A: 1.0, B: 0.0}
    assert d["response_monthly"]["2024-01"][B] == 300
    assert d["response_monthly"]["2024-02"] == {A: None, B: None}
    assert d["pauses"][0] == {"start": "2024-01-01", "end": "2024-01-20", "days": 18, "returned_by": B}
    assert d["first_message"] == {"date": "2024-01-01", "by": A}


def test_records():
    ms = [msg(A, at(0), "один два три четыре пять"), msg(B, at(1), "ок"), msg(A, at(2), "ок")] + \
         [msg(B, at(1000 + i), "x") for i in range(7)]
    r = records.analyze(ctx_of(ms))
    assert r["longest_session"]["messages"] == 7
    assert r["longest_message"][A] == {"words": 5, "date": "2024-01-01"}
    assert r["peak_hour"]["count"] >= 3

