import os
import time
from datetime import timedelta

from django.utils import timezone

from reports.models import ReportVersion


def test_cleanup(settings_tmp_upload, user):
    from reports.tasks import cleanup_uploads
    old = settings_tmp_upload / "old.json"; old.write_text("{}")
    os.utime(old, (time.time() - 7200, time.time() - 7200))
    new = settings_tmp_upload / "new.json"; new.write_text("{}")
    assert cleanup_uploads() == 1 and not old.exists() and new.exists()


def test_cleanup_missing_dir_and_subdirs(settings_tmp_upload, settings, db):
    from reports.tasks import cleanup_uploads
    sub = settings_tmp_upload / "sub"
    sub.mkdir()
    os.utime(sub, (time.time() - 7200, time.time() - 7200))
    assert cleanup_uploads() == 0 and sub.exists()
    settings.UPLOAD_DIR = str(settings_tmp_upload / "missing")
    assert cleanup_uploads() == 0


def test_cleanup_stale_versions(settings_tmp_upload, user):
    from reports.tasks import cleanup_uploads
    stale_p = ReportVersion.objects.create(owner=user, status="pending", upload_path="/x")
    stale_q = ReportVersion.objects.create(owner=user, status="processing")
    stale_done = ReportVersion.objects.create(owner=user, status="done")
    fresh = ReportVersion.objects.create(owner=user, status="pending", upload_path="/y")
    ReportVersion.objects.filter(pk__in=[stale_p.pk, stale_q.pk, stale_done.pk]).update(
        created_at=timezone.now() - timedelta(hours=2)
    )
    cleanup_uploads()
    for v in (stale_p, stale_q):
        v.refresh_from_db()
        assert (v.status, v.error_code, v.upload_path) == ("failed", "timeout", "")
    stale_done.refresh_from_db(); fresh.refresh_from_db()
    assert stale_done.status == "done"
    assert (fresh.status, fresh.upload_path) == ("pending", "/y")


def test_cleanup_removes_stale_upload_names(settings_tmp_upload, db):
    from reports.tasks import cleanup_uploads
    for name in ("a.upload", "b.json"):
        p = settings_tmp_upload / name; p.write_text("x")
        os.utime(p, (time.time() - 7200, time.time() - 7200))
    assert cleanup_uploads() == 2
