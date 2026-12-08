import os
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile


@patch("reports.views.analyze_version")
def test_upload_creates_pending_version(task, client_auth, settings_tmp_upload, django_capture_on_commit_callbacks):
    f = SimpleUploadedFile("result.json", b'{"messages": []}', content_type="application/json")
    with django_capture_on_commit_callbacks(execute=True):
        r = client_auth.post("/api/uploads", {"file": f}, format="multipart")
    assert r.status_code == 202
    from reports.models import ReportVersion
    v = ReportVersion.objects.get(pk=r.json()["version_id"])
    assert v.status == "pending" and v.upload_path.endswith(".upload")
    assert open(v.upload_path, "rb").read() == b'{"messages": []}'
    task.delay.assert_called_once_with(str(v.pk))


def test_upload_requires_login(client, db):
    assert client.post("/api/uploads").status_code == 403


@patch("reports.views.analyze_version")
def test_busy(task, client_auth, user, settings_tmp_upload):
    from reports.models import ReportVersion
    ReportVersion.objects.create(owner=user, status="processing")
    f = SimpleUploadedFile("r.json", b"{}")
    r = client_auth.post("/api/uploads", {"file": f}, format="multipart")
    assert r.status_code == 429 and r.json() == {"code": "busy"}


@patch("reports.views.analyze_version")
def test_too_large(task, client_auth, settings_tmp_upload, monkeypatch):
    monkeypatch.setattr("reports.views.MAX_UPLOAD_BYTES", 10)
    r = client_auth.post("/api/uploads", {"file": SimpleUploadedFile("r.json", b"x" * 11)}, format="multipart")
    assert r.status_code == 413 and r.json() == {"code": "too_large"}


@patch("reports.views.analyze_version")
def test_no_file(task, client_auth, settings_tmp_upload):
    r = client_auth.post("/api/uploads", {}, format="multipart")
    assert r.status_code == 400 and r.json() == {"code": "no_file"}


@patch("reports.views.analyze_version")
def test_daily_limit(task, client_auth, user, settings_tmp_upload):
    from reports.models import ReportVersion
    for _ in range(20):
        ReportVersion.objects.create(owner=user, status="done")
    r = client_auth.post("/api/uploads", {"file": SimpleUploadedFile("r.json", b"{}")}, format="multipart")
    assert r.status_code == 429 and r.json() == {"code": "daily_limit"}


@patch("reports.views.analyze_version")
def test_upload_dir_created_when_missing(task, client_auth, settings, tmp_path):
    missing = tmp_path / "not" / "yet"
    settings.UPLOAD_DIR = str(missing)
    settings.FILE_UPLOAD_TEMP_DIR = str(missing)
    r = client_auth.post("/api/uploads", {"file": SimpleUploadedFile("r.json", b"{}")}, format="multipart")
    assert r.status_code == 202
    assert missing.is_dir()


@patch("reports.views.analyze_version")
def test_temporary_file_is_moved(task, client_auth, settings, settings_tmp_upload):
    from django.test import override_settings
    settings.FILE_UPLOAD_TEMP_DIR = str(settings_tmp_upload)
    body = b"y" * 64
    with override_settings(FILE_UPLOAD_MAX_MEMORY_SIZE=8):
        r = client_auth.post("/api/uploads", {"file": SimpleUploadedFile("r.json", body)}, format="multipart")
    assert r.status_code == 202
    from reports.models import ReportVersion
    v = ReportVersion.objects.get(pk=r.json()["version_id"])
    assert open(v.upload_path, "rb").read() == body
    assert os.path.dirname(v.upload_path) == str(settings_tmp_upload)
