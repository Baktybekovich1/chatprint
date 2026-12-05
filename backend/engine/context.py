"""Shared analysis context: sessions and response times."""
from dataclasses import dataclass

from engine.constants import SESSION_GAP
from engine.models import ParsedChat


@dataclass(frozen=True, slots=True)
class Session:
    start: int  # inclusive indices into chat.messages
    end: int


@dataclass(slots=True)
class Context:
    chat: ParsedChat
    pids: list[str]
    sessions: list[Session]
    responses: dict[str, list[tuple[int, int]]]  # pid -> [(seconds, index_of_reply)]


def build_context(chat: ParsedChat) -> Context:
    msgs = chat.messages
    sessions: list[Session] = []
    responses: dict[str, list[tuple[int, int]]] = {p: [] for p in chat.pids}
    start = 0
    for i in range(1, len(msgs) + 1):
        if i == len(msgs) or msgs[i].ts - msgs[i - 1].ts >= SESSION_GAP:
            sessions.append(Session(start, i - 1))
            start = i
            continue
        # Same session: a message right after another participant's is a response.
        prev, cur = msgs[i - 1], msgs[i]
        if prev.author != cur.author:
            responses.setdefault(cur.author, []).append(
                (int((cur.ts - prev.ts).total_seconds()), i))
    return Context(chat, chat.pids, sessions, responses)
