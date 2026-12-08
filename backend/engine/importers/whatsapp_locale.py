"""Localized WhatsApp placeholder strings. Add a language by adding one dict entry to LOCALES.

Entries are plain phrases (matched case-insensitively, optional surrounding <>); ru/en are
verified against real exports, ky/kk are best-effort and easy to extend.
"""
import re

# kind -> phrases. "typed" maps a Message.media type to "<kind> omitted"-style phrases (iOS).
LOCALES: dict[str, dict] = {
    "en": {
        "media_omitted": ["Media omitted"],
        "deleted": ["This message was deleted", "You deleted this message"],
        "edited": ["This message was edited"],
        "missed": ["Missed voice call", "Missed video call"],
        "typed": {
            "photo": ["image omitted"], "video": ["video omitted"], "voice": ["audio omitted"],
            "sticker": ["sticker omitted"], "gif": ["GIF omitted"],
            "file": ["document omitted", "contact card omitted"],
        },
        "file_attached": ["file attached"],
    },
    "ru": {
        "media_omitted": ["Без медиафайлов", "Медиафайлы не включены"],
        "deleted": ["Это сообщение удалено", "Данное сообщение удалено", "Вы удалили это сообщение"],
        "edited": ["Это сообщение было изменено", "Сообщение изменено"],
        "missed": ["Пропущенный аудиозвонок", "Пропущенный видеозвонок", "Пропущенный звонок"],
        "typed": {
            "photo": ["изображение отсутствует"], "video": ["видео отсутствует"],
            "voice": ["аудиофайл отсутствует", "аудио отсутствует"], "sticker": ["стикер отсутствует"],
            "gif": ["GIF отсутствует"], "file": ["документ отсутствует"],
        },
        "file_attached": ["файл добавлен", "файл прикреплен", "файл прикреплён"],
    },
    "ky": {  # best effort
        "media_omitted": ["Медиафайлсыз", "Медиа жок"],
        "deleted": ["Бул билдирүү өчүрүлдү", "Сиз бул билдирүүнү өчүрдүңүз"],
        "edited": ["Бул билдирүү түзөтүлдү", "Бул билдирүү өзгөртүлдү"],
        "missed": ["Жооп берилбеген аудио чалуу", "Жооп берилбеген видео чалуу",
                   "Өткөрүлгөн аудио чалуу", "Өткөрүлгөн видео чалуу"],
        "typed": {}, "file_attached": ["файл тиркелди"],
    },
    "kk": {  # best effort
        "media_omitted": ["Медиафайлсыз", "Медиа жоқ"],
        "deleted": ["Бұл хабарлама жойылды", "Сіз бұл хабарламаны жойдыңыз"],
        "edited": ["Бұл хабарлама өзгертілді"],
        "missed": ["Өткізіп алған аудио қоңырау", "Өткізіп алған бейне қоңырау",
                   "Өткізіп алынған аудио қоңырау", "Өткізіп алынған бейне қоңырау"],
        "typed": {}, "file_attached": ["файл тіркелді"],
    },
}


def _alt(phrases) -> str:
    return "|".join(re.escape(p) for p in phrases)


def _collect(kind: str) -> list[str]:
    return [p for loc in LOCALES.values() for p in loc.get(kind, [])]


_FLAGS = re.IGNORECASE
MEDIA_OMITTED_RE = re.compile(rf"<?(?:{_alt(_collect('media_omitted'))})>?", _FLAGS)
DELETED_RE = re.compile(rf"<?(?:{_alt(_collect('deleted'))})\.?>?", _FLAGS)
MISSED_RE = re.compile(rf"(?:{_alt(_collect('missed'))})", _FLAGS)  # prefix match
EDITED_SUFFIX_RE = re.compile(rf"\s*<(?:{_alt(_collect('edited'))})>\s*$", _FLAGS)
FILE_ATTACHED_RE = re.compile(rf"^\S.*?\s*\((?:{_alt(_collect('file_attached'))})\)\s*$", _FLAGS)
TYPED_OMITTED = [
    (media, re.compile(rf"<?(?:{_alt(ph)})>?", _FLAGS))
    for media in ("photo", "video", "voice", "audio", "sticker", "gif", "file")
    if (ph := [p for loc in LOCALES.values() for p in loc.get("typed", {}).get(media, [])])
]
ATTACHED_RE = re.compile(r"<(?:attached|вложение|тіркеме|тиркеме)\s*:\s*([^>]*)>", _FLAGS)

# iOS logs every call: "Аудиозвонок, 18 сек." / "Voice call, 1 min" / "Видеозвонок, Нет ответа".
CALL_RE = re.compile(
    r"(?:групповой\s+)?(?:аудиозвонок|видеозвонок)|(?:group\s+)?(?:voice|video)\s+call", _FLAGS)
NO_ANSWER_RE = re.compile(r"нет ответа|no answer|отклон[её]н|declined|занято|busy", _FLAGS)
DURATION_PART_RE = re.compile(r"(\d+)\s*(ч|час|h|hr|мин|min|сек|с|sec|s)\b\.?", _FLAGS)
_UNIT_SECONDS = {"ч": 3600, "час": 3600, "h": 3600, "hr": 3600, "мин": 60, "min": 60}
# Notices that iOS writes under the chat's name, e.g. the end-to-end encryption banner.
SYSTEM_RE = re.compile(r"сообщения и звонки защищены|messages and calls are end-to-end", _FLAGS)


def call_duration(rest: str) -> int:
    return sum(int(n) * _UNIT_SECONDS.get(u.lower(), 1) for n, u in DURATION_PART_RE.findall(rest))
