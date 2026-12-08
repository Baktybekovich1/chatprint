import pytest
from django.db import IntegrityError, transaction

from reports.models import Chat


def test_chat_source_default_and_unique(user, db):
    c = Chat.objects.create(owner=user, tg_chat_id=1, title="a")
    assert c.source == "telegram"
    Chat.objects.create(owner=user, source="whatsapp", tg_chat_id=1, title="b")
    with pytest.raises(IntegrityError), transaction.atomic():
        Chat.objects.create(owner=user, source="whatsapp", tg_chat_id=1, title="c")


def test_chats_api_exposes_source(client_auth, user):
    from reports.models import ReportVersion
    c = Chat.objects.create(owner=user, source="whatsapp", tg_chat_id=5, title="w")
    ReportVersion.objects.create(owner=user, chat=c, status="done")
    r = client_auth.get("/api/chats")
    assert r.status_code == 200
    assert [c["source"] for c in r.json()] == ["whatsapp"]


def test_version_detail_chat_has_source(client_auth, user):
    from reports.models import ReportVersion
    c = Chat.objects.create(owner=user, source="whatsapp", tg_chat_id=5, title="w")
    v = ReportVersion.objects.create(owner=user, chat=c, status="done")
    r = client_auth.get(f"/api/versions/{v.pk}")
    assert r.json()["chat"]["source"] == "whatsapp"
