import logging
import os
import time
from datetime import timedelta

from celery import shared_task
from celery.exceptions import SoftTimeLimitExceeded
from django.conf import settings
from django.utils import timezone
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
    stage = "parse"
    try:
        with open(path, "rb") as f:
            chat = parse_export(f)
        chat_obj, _ = Chat.objects.get_or_create(
            owner=version.owner,
            source=getattr(chat, "source", "telegram"),
            tg_chat_id=chat.chat_id,
            defaults={"title": (chat.name or "")[:200]},
        )
        qs.update(chat=chat_obj)
        def on_stage(s):
            nonlocal stage
            stage = s
            qs.update(stage=s)

        report = run_all(chat, on_stage=on_stage)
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
    except Exception as e:
        # No traceback: it may carry words from the chat.
        logger.error("analysis failed: version=%s stage=%s error=%s", version.pk, stage, type(e).__name__)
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


UPLOAD_MAX_AGE_SECONDS = 3600


@shared_task
def cleanup_uploads() -> int:
    """Delete stale upload files and fail versions stuck in pending/processing."""
    cutoff = time.time() - UPLOAD_MAX_AGE_SECONDS
    deleted = 0
    upload_dir = settings.UPLOAD_DIR
    if os.path.isdir(upload_dir):
        with os.scandir(upload_dir) as it:
            for entry in it:
                try:
                    if not entry.is_file(follow_symlinks=False):
                        continue
                    if entry.stat(follow_symlinks=False).st_mtime >= cutoff:
                        continue
                    os.remove(entry.path)
                    deleted += 1
                except FileNotFoundError:
                    continue
                except OSError:
                    logger.warning("could not delete stale upload")
    ReportVersion.objects.filter(
        status__in=["pending", "processing"],
        created_at__lt=timezone.now() - timedelta(seconds=UPLOAD_MAX_AGE_SECONDS),
    ).update(status="failed", error_code="timeout", upload_path="")
    return deleted
