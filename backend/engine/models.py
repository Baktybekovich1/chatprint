"""Parsed chat data model."""
from dataclasses import dataclass, field
from datetime import datetime


@dataclass(frozen=True, slots=True)
class Participant:
    id: str
    name: str


@dataclass(frozen=True, slots=True)
class Reaction:
    emoji: str
    count: int
    from_ids: tuple[str, ...]


@dataclass(slots=True)
class Message:
    id: int
    author: str
    ts: datetime
    text: str
    lemmas: tuple[str, ...] = ()
    reply_to: int | None = None
    edited: bool = False
    forwarded_from: str | None = None
    media: str | None = None  # voice|video_note|sticker|gif|video|audio|photo|file|location|poll
    duration: int = 0
    sticker_emoji: str | None = None
    links: tuple[str, ...] = ()  # domains, without "www."
    reactions: tuple[Reaction, ...] = ()


@dataclass(frozen=True, slots=True)
class Call:
    author: str
    ts: datetime
    duration: int
    outcome: str  # completed|missed|busy


@dataclass(slots=True)
class ParsedChat:
    chat_id: int
    name: str
    chat_type: str
    participants: list[Participant] = field(default_factory=list)  # order of first appearance
    messages: list[Message] = field(default_factory=list)  # sorted by (ts, id)
    calls: list[Call] = field(default_factory=list)
    source: str = "telegram"  # telegram|whatsapp

    @property
    def pids(self) -> list[str]:
        return [p.id for p in self.participants]
