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
            "photo": ["image omitted"], "video": ["video omitted"], "audio": ["audio omitted"],
            "sticker": ["sticker omitted"], "gif": ["GIF omitted"],
            "file": ["document omitted", "contact card omitted"],
        },
        "file_attached": ["file attached"],
    },
    "ru": {
        "media_omitted": ["Без медиафайлов", "Медиафайлы не включены"],
        "deleted": ["Это сообщение удалено", "Вы удалили это сообщение"],
        "edited": ["Это сообщение было изменено"],
        "missed": ["Пропущенный аудиозвонок", "Пропущенный видеозвонок", "Пропущенный звонок"],
        "typed": {
            "photo": ["изображение отсутствует"], "video": ["видео отсутствует"],
            "audio": ["аудио отсутствует"], "sticker": ["стикер отсутствует"],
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
    for media in ("photo", "video", "audio", "sticker", "gif", "file")
    if (ph := [p for loc in LOCALES.values() for p in loc.get("typed", {}).get(media, [])])
]
ATTACHED_RE = re.compile(r"<(?:attached|вложение|тіркеме|тиркеме)\s*:\s*([^>]*)>", _FLAGS)
