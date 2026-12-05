import json

from engine import run_all
from tests.engine.factory import A, B, at, chat, msg

SECTION_KEYS = {"volume", "initiative", "response", "activity", "night", "words", "contagious", "emoji",
                "laughter", "affection", "style", "media", "calls", "reactions", "replies", "dynamics",
                "records", "awards", "radar"}


def sample():
    ms = []
    for d in range(1, 29):
        ms += [msg(A, f"2024-02-{d:02d}T22:00:00", "привет как ты 😂"),
               msg(B, f"2024-02-{d:02d}T22:03:00", "ахах норм, люблю"),
               msg(A, f"2024-02-{d:02d}T22:04:00", media_type="voice_message", duration_seconds=9)]
    return chat(ms)


def test_report_shape_and_json():
    stages = []
    r = run_all(sample(), on_stage=stages.append)
    assert stages == ["count", "words", "charts"]
    assert r["schema"] == 1 and set(r["sections"]) == SECTION_KEYS
    assert r["meta"]["message_count"] == 84 and r["meta"]["participants"][0] == {"id": A, "name": "Akai"}
    assert r["meta"]["days_span"] == 28 and r["meta"]["first_date"] == "2024-02-01"
    json.dumps(r, ensure_ascii=False)


def test_awards():
    aw = {a["key"]: a for a in run_all(sample())["sections"]["awards"]}
    assert len(aw) == 10
    assert aw["voice_king"]["winner"] == A and aw["voice_king"]["value"] == 28
    assert aw["laugh_maker"]["winner"] == A
    assert aw["speedrunner"]["winner"] == A          # A replies in 60s, B in 180s; 28 replies each
    assert aw["caller"]["winner"] is None and aw["caller"]["value"] is None


def test_one_sided_chat_no_crash():
    r = run_all(chat([msg(A, at(i), "алло") for i in range(30)] + [msg(B, at(40), "ок")]))
    vals = r["sections"]["radar"]["values"]
    assert all(0 <= v <= 100 for v in vals[A] + vals[B])
    assert all(98 <= a + b <= 102 for a, b in zip(vals[A], vals[B]))   # shares per axis, rounding
    assert r["sections"]["calls"]["longest"] is None
