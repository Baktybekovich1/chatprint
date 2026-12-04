import logging
import os

from celery import shared_task
from celery.exceptions import SoftTimeLimitExceeded
from engine import ExportError, parse_export, run_all

from .models import Chat, ReportVersion

logger = logging.getLogger(__name__)


@shared_task(acks_late=True, soft_time_limit=870, time_limit=900)
def analyze_version(version_id: str) -> None:
    # Atomic claim: redelivered, duplicate, finished or missing versions are no-ops.
    claimed = ReportVersion.objects.filter(pk=version_id, status="pending").update(
        status="processing", stage="parse"
    )
    if not claimed:
        return
    version = ReportVersion.objects.get(pk=version_id)
    # Updates go through .update() so the polling API sees them mid-run.
    qs = ReportVersion.objects.filter(pk=version.pk)
    path = version.upload_path
    try:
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
    except SoftTimeLimitExceeded:
        logger.error("analyze_version timed out for %s", version.pk)
        qs.update(status="failed", error_code="timeout")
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
        except OSError:
            logger.warning("could not delete upload for %s", version.pk)
        qs.update(upload_path="")
