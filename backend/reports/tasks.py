import logging
import os

from celery import shared_task
from engine import ExportError, parse_export, run_all

from .models import Chat, ReportVersion

logger = logging.getLogger(__name__)


@shared_task(acks_late=True, time_limit=900)
def analyze_version(version_id: str) -> None:
    version = ReportVersion.objects.filter(pk=version_id).first()
    if version is None:
        return
    qs = ReportVersion.objects.filter(pk=version.pk)
    path = version.upload_path
    try:
        # Updates go through .update() so the polling API sees them mid-run.
        qs.update(status="processing", stage="parse")
        with open(path, "rb") as f:
            chat = parse_export(f)
        chat_obj, _ = Chat.objects.get_or_create(
            owner=version.owner,
            tg_chat_id=chat.chat_id,
            defaults={"title": chat.name},
        )
        qs.update(chat=chat_obj)
        report = run_all(chat, on_stage=lambda stage: qs.update(stage=stage))
        meta = report["meta"]
        qs.update(
            status="done",
            data=report,
            message_count=meta["message_count"],
            first_date=meta["first_date"],
            last_date=meta["last_date"],
        )
    except ExportError as e:
        qs.update(status="failed", error_code=e.code)
    except Exception:
        # Never log message text; the traceback only.
        logger.exception("analyze_version failed for %s", version.pk)
        qs.update(status="failed", error_code="internal")
    finally:
        try:
            if path:
                os.remove(path)
        except FileNotFoundError:
            pass
        qs.update(upload_path="")
