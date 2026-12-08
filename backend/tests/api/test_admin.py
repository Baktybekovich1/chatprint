import pytest
from django.urls import reverse

from reports.models import Chat, ReportVersion


@pytest.fixture
def staff(db, django_user_model):
    return django_user_model.objects.create_user(
        username="boss", email="boss@example.com", is_staff=True, is_superuser=True
    )


def test_admin_requires_staff(client, user):
    client.force_login(user)
    resp = client.get("/api/admin/")
    assert resp.status_code == 302 and "login" in resp["Location"]


def test_admin_index_shows_stats(client, staff, user):
    c = Chat.objects.create(owner=user, source="whatsapp", tg_chat_id=1, title="t")
    ReportVersion.objects.create(owner=user, chat=c, status="done", message_count=10)
    ReportVersion.objects.create(owner=user, chat=c, status="failed")
    client.force_login(staff)
    resp = client.get("/api/admin/")
    assert resp.status_code == 200
    body = resp.content.decode()
    assert "Users" in body and "Analyses done" in body
    assert resp.context["stats"]["done"] == 1
    assert resp.context["stats"]["failed"] == 1
    assert resp.context["stats"]["users"] == 2


def test_admin_lists_render_and_hide_report_data(client, staff, user):
    c = Chat.objects.create(owner=user, tg_chat_id=1, title="t")
    v = ReportVersion.objects.create(owner=user, chat=c, status="done", data={"secret": "words"})
    client.force_login(staff)
    for name in ("accounts_user", "reports_chat", "reports_reportversion"):
        assert client.get(reverse(f"admin:{name}_changelist")).status_code == 200
    detail = client.get(reverse("admin:reports_reportversion_change", args=[v.pk]))
    assert detail.status_code == 200 and "secret" not in detail.content.decode()
