from engine.analyzers import activity, night
from engine.context import build_context
from tests.engine.factory import A, B, msg, chat


def ctx_of(ms):
    return build_context(chat(ms))


def test_heatmap_calendar_monthly_busiest():
    # 2024-01-01 is Monday
    ms = [msg(A, "2024-01-01T10:15:00")] * 3 + [msg(B, "2024-01-01T10:40:00")] * 2 + \
         [msg(B, "2024-02-03T23:00:00")] * 6
    a = activity.analyze(ctx_of(ms))
    assert a["heatmap"][A][0][10] == 3 and a["heatmap"][B][5][23] == 6
    assert a["calendar"] == {"2024-01-01": 5, "2024-02-03": 6}
    assert a["monthly"]["2024-01"] == {A: 3, B: 2}
    assert a["busiest_day"] == {"date": "2024-02-03", "count": 6}
    assert a["both_active_by_hour"][10] == 1 and a["both_active_by_hour"][23] == 0


def test_streak():
    days = ["2024-03-01", "2024-03-02", "2024-03-03", "2024-03-05"]
    ms = [msg(A if i % 2 else B, f"{d}T12:00:00") for d in days for i in range(3)]
    s = activity.analyze(ctx_of(ms))["longest_streak"]
    assert s == {"days": 3, "start": "2024-03-01", "end": "2024-03-03"}


def test_chronotype():
    ms = [msg(A, f"2024-01-0{d}T23:30:00") for d in range(1, 8)] + \
         [msg(B, f"2024-01-0{d}T07:00:00") for d in range(1, 8)]
    assert activity.analyze(ctx_of(ms))["chronotype"] == {A: "owl", B: "lark"}


def test_night():
    ms = [msg(A, "2024-01-01T22:00:00"), msg(B, "2024-01-02T02:00:00"),     # day 01: last = B (02:00)
          msg(A, "2024-01-02T08:00:00"), msg(B, "2024-01-02T09:00:00")] + \
         [msg(B, "2024-01-03T12:00:00")] * 8
    n = night.analyze(ctx_of(ms))
    assert n["messages"] == {A: 0, B: 1}
    assert n["first_in_morning"] == {A: 2, B: 1}   # days 01 (A 22:00), 02 (A 08:00), 03 (B)
    assert n["last_before_sleep"][B] == 3


def test_empty_and_silent_participant():
    a = activity.analyze(ctx_of([msg(A, "2024-01-01T12:00:00")] * 10))
    assert a["busiest_day"] == {"date": "2024-01-01", "count": 10}
    assert a["chronotype"] == {A: "day"}
    assert a["both_active_by_hour"][12] == 1  # sole participant counts as "all"
