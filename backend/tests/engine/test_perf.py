import io
import json
import random
import time
from datetime import datetime, timedelta

import pytest

from engine import parse_export, run_all

N = 300_000


def _vocabulary(rng: random.Random) -> list[str]:
    ru = "абвгдежзиклмнопрстуфхцчшэюя"
    ky = "аеиоуыөүңгк"
    en = "abcdefghilmnoprstuwy"

    def make(alpha, lo, hi):
        return "".join(rng.choice(alpha) for _ in range(rng.randint(lo, hi)))

    words = [make(ru, 3, 9) for _ in range(150)] + [make(ky, 3, 8) + "ың" for _ in range(80)]
    words += [make(en, 3, 8) for _ in range(80)]
    words += ["привет", "люблю", "ахах", "спасибо", "скучаю", "lol", "рахмат", "сүйөм"]
    return words


def build_payload() -> bytes:
    rng = random.Random(7)
    vocab = _vocabulary(rng)
    emoji = ["😂", "❤️", "🔥", "😭", "👍"]
    people = [("user1", "Akai"), ("user2", "Aiperi")]
    msgs = []
    cur = datetime(2024, 1, 1, 10, 0, 0)
    for i in range(1, N + 1):
        cur += timedelta(seconds=rng.choice((20, 45, 90, 400, 3000, 20000)))
        pid, name = people[0] if rng.random() < 0.55 else people[1]
        m = {"id": i, "type": "message", "date": cur.isoformat(), "from": name, "from_id": pid}
        r = rng.random()
        if r < 0.03:
            m.update(text="", media_type="voice_message", duration_seconds=rng.randint(2, 60))
        else:
            text = " ".join(rng.choice(vocab) for _ in range(rng.randint(1, 12)))
            if rng.random() < 0.2:
                text += " " + rng.choice(emoji)
            m["text"] = text
        if i > 10 and rng.random() < 0.1:
            m["reply_to_message_id"] = i - rng.randint(1, 10)
        msgs.append(m)
    return json.dumps({"name": "Perf", "type": "personal_chat", "id": 1, "messages": msgs},
                      ensure_ascii=False).encode()


@pytest.mark.slow
def test_300k_messages_under_90s():
    payload = build_payload()
    t = time.perf_counter()
    report = run_all(parse_export(io.BytesIO(payload)))
    elapsed = time.perf_counter() - t
    print(f"\nparse+run_all on {N} messages: {elapsed:.1f}s")
    assert report["meta"]["message_count"] == N
    assert elapsed < 90
