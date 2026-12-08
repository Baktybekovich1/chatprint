"""Export importers; `parse_export` sniffs the format (Telegram JSON, WhatsApp txt/zip)."""
import zipfile
from typing import BinaryIO

from engine.constants import MAX_UPLOAD_BYTES
from engine.errors import ExportError
from engine.importers.telegram import parse_telegram
from engine.importers.whatsapp import parse_whatsapp
from engine.models import ParsedChat

_BOM = b"\xef\xbb\xbf"


def _zip_chat(fp: BinaryIO) -> ParsedChat:
    try:
        zf = zipfile.ZipFile(fp)
    except zipfile.BadZipFile as e:
        raise ExportError("not_json") from e
    with zf:
        txts = [i for i in zf.infolist()
                if not i.is_dir() and i.filename.lower().endswith(".txt")
                and not i.filename.startswith("__MACOSX/")]
        pick = [i for i in txts if i.filename.rsplit("/", 1)[-1].lower() == "_chat.txt"]
        pick = pick or (txts if len(txts) == 1 else [])
        if not pick:
            raise ExportError("zip_no_chat")
        info = pick[0]
        if info.file_size > MAX_UPLOAD_BYTES:
            raise ExportError("too_large")
        try:
            with zf.open(info) as member:
                return parse_whatsapp(member)
        except (zipfile.BadZipFile, RuntimeError, NotImplementedError, EOFError) as e:
            raise ExportError("not_json") from e


def parse_export(fp: BinaryIO) -> ParsedChat:
    head = fp.read(4096)
    fp.seek(0)
    if head.startswith(b"PK\x03\x04"):
        return _zip_chat(fp)
    if head.startswith(_BOM):
        head = head[len(_BOM):]
    if head.lstrip()[:1] == b"{":
        return parse_telegram(fp)
    return parse_whatsapp(fp)
