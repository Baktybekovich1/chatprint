import json
import pathlib

FIX = pathlib.Path(__file__).parent / "fixtures" / "small_export.json"


def make_version(user, tmp_path, content: bytes | None = None):
    from reports.models import ReportVersion

    p = tmp_path / "u.json"
    p.write_bytes(content if content is not None else FIX.read_bytes())
    return ReportVersion.objects.create(owner=user, upload_path=str(p))


def test_success(user, tmp_path):
    from reports.tasks import analyze_version

    v = make_version(user, tmp_path)
    analyze_version(str(v.pk))
    v.refresh_from_db()
    assert v.status == "done" and v.data["schema"] == 1 and v.message_count == 40
    assert v.chat.tg_chat_id == 777 and v.chat.title == "Aiperi"
    assert v.first_date is not None and v.last_date is not None
    assert not (tmp_path / "u.json").exists() and v.upload_path == ""


def test_second_upload_same_chat_new_version(user, tmp_path):
    from reports.tasks import analyze_version

    v1 = make_version(user, tmp_path)
    analyze_version(str(v1.pk))
    v2 = make_version(user, tmp_path)
    analyze_version(str(v2.pk))
    v1.refresh_from_db()
    v2.refresh_from_db()
    assert v1.chat_id == v2.chat_id and v1.status == v2.status == "done"


def test_export_error(user, tmp_path):
    from reports.tasks import analyze_version

    v = make_version(user, tmp_path, b"garbage")
    analyze_version(str(v.pk))
    v.refresh_from_db()
    assert v.status == "failed" and v.error_code == "not_json"
    assert not (tmp_path / "u.json").exists()


def test_unexpected_error(user, tmp_path, monkeypatch):
    from reports import tasks

    monkeypatch.setattr(tasks, "run_all", lambda *a, **k: 1 / 0)
    v = make_version(user, tmp_path)
    tasks.analyze_version(str(v.pk))
    v.refresh_from_db()
    assert v.status == "failed" and v.error_code == "internal"
    assert not (tmp_path / "u.json").exists()


def test_missing_version_returns(db):
    from reports.tasks import analyze_version

    analyze_version("00000000-0000-0000-0000-000000000000")


def test_delay_with_eager_fixture(user, tmp_path, celery_eager):
    from reports.tasks import analyze_version

    v = make_version(user, tmp_path)
    analyze_version.delay(str(v.pk))
    v.refresh_from_db()
    assert v.status == "done"


def test_rerun_is_idempotent(user, tmp_path):
    from reports.tasks import analyze_version

    v = make_version(user, tmp_path)
    analyze_version(str(v.pk))
    analyze_version(str(v.pk))
    v.refresh_from_db()
    assert v.status == "done" and v.data["schema"] == 1 and v.error_code == ""


def test_soft_time_limit(user, tmp_path, monkeypatch):
    from celery.exceptions import SoftTimeLimitExceeded

    from reports import tasks

    def boom(*a, **k):
        raise SoftTimeLimitExceeded()

    monkeypatch.setattr(tasks, "run_all", boom)
    v = make_version(user, tmp_path)
    tasks.analyze_version(str(v.pk))
    v.refresh_from_db()
    assert v.status == "failed" and v.error_code == "timeout"
    assert not (tmp_path / "u.json").exists() and v.upload_path == ""


def test_unexpected_error_logs_no_traceback(user, tmp_path, monkeypatch, caplog):
    from reports import tasks

    monkeypatch.setattr(tasks, "run_all", lambda *a, **k: 1 / 0)
    v = make_version(user, tmp_path)
    tasks.analyze_version(str(v.pk))
    rec = [r for r in caplog.records if "analysis failed" in r.getMessage()]
    assert rec and "ZeroDivisionError" in rec[0].getMessage() and rec[0].exc_info is None


def test_long_chat_name_truncated_in_title(user, tmp_path):
    from reports.tasks import analyze_version

    data = json.loads(FIX.read_bytes())
    data["name"] = "N" * 300
    v = make_version(user, tmp_path, json.dumps(data).encode())
    analyze_version(str(v.pk))
    v.refresh_from_db()
    assert v.status == "done" and len(v.chat.title) == 200
