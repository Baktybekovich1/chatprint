"""Builders for Telegram export dicts, shared by engine tests."""
import io
import itertools
import json
from datetime import datetime, timedelta

from engine.models import ParsedChat
from engine.parser import parse_export

A = "user1"
B = "user2"
NAMES = {A: "Akai", B: "Aiperi"}

_ids = itertools.count(1)
_BASE = datetime(2024, 1, 1, 10, 0, 0)


def msg(author: str, ts: str, text: str | list = "", **extra) -> dict:
    return {"id": next(_ids), "type": "message", "date": ts, "from": NAMES[author],
            "from_id": author, "text": text, **extra}


def call(author: str, ts: str, duration: int, reason: str = "hangup") -> dict:
    return {"id": next(_ids), "type": "service", "date": ts, "actor": NAMES[author],
            "actor_id": author, "action": "phone_call",
            "duration_seconds": duration, "discard_reason": reason}


def export(messages: list[dict], *, chat_type="personal_chat", chat_id=42, name="Aiperi") -> bytes:
    # Copy each message: tests write [msg(...)] * 5, which repeats one dict.
    msgs = [{**m, "id": i} for i, m in enumerate(messages, start=1)]
    return json.dumps({"name": name, "type": chat_type, "id": chat_id, "messages": msgs},
                      ensure_ascii=False).encode()


def chat(messages: list[dict], **kw) -> ParsedChat:
    return parse_export(io.BytesIO(export(messages, **kw)))


def at(minutes: int) -> str:
    return (_BASE + timedelta(minutes=minutes)).isoformat()
