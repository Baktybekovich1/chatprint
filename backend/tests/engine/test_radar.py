from engine.analyzers import radar


def test_speed_median_zero_is_fastest_not_no_data():
    z = {p: {} for p in ("a", "b", "c")}
    s = {"response": {"median_sec": {"a": 0, "b": 1, "c": None}},
         "volume": {"messages": {"a": 1, "b": 1, "c": 1}},
         "initiative": {"started": {"a": 1, "b": 1, "c": 1}},
         "emoji": {"total": {"a": 0, "b": 0, "c": 0}},
         "laughter": {"laughs": {"a": 0, "b": 0, "c": 0}},
         "affection": {"love": {"a": 0, "b": 0, "c": 0}, "tender": {"a": 0, "b": 0, "c": 0}},
         "media": {k: {p: {"count": 0} for p in z} for k in ("voice", "video_notes")}
                  | {"photos": {p: 0 for p in z}, "stickers": {p: 0 for p in z}},
         "night": {"messages": {"a": 0, "b": 0, "c": 0}}}
    out = radar.derive(s, ["a", "b", "c"])
    i = out["axes"].index("speed")
    assert out["values"]["a"][i] == 50 and out["values"]["b"][i] == 50
    assert out["values"]["c"][i] == 0
