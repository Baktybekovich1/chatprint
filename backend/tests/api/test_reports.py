def test_version_detail_and_404_for_other(client_auth, user, other_user):
    from reports.models import ReportVersion
    mine = ReportVersion.objects.create(owner=user, status="done", data={"schema": 1})
    theirs = ReportVersion.objects.create(owner=other_user, status="done", data={"schema": 1})
    assert client_auth.get(f"/api/versions/{mine.pk}").json()["data"] == {"schema": 1}
    assert client_auth.get(f"/api/versions/{theirs.pk}").status_code == 404

def test_pending_has_no_data(client_auth, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="processing", stage="words")
    j = client_auth.get(f"/api/versions/{v.pk}").json()
    assert j["data"] is None and j["stage"] == "words"

def test_chats_list_rename_delete(client_auth, user):
    from reports.models import Chat, ReportVersion
    c = Chat.objects.create(owner=user, tg_chat_id=1, title="Aiperi")
    v = ReportVersion.objects.create(owner=user, chat=c, status="done")
    assert client_auth.get("/api/chats").json()[0]["versions"][0]["id"] == str(v.pk)
    assert client_auth.patch(f"/api/chats/{c.pk}", {"title": "Зая"}, format="json").json()["title"] == "Зая"
    assert client_auth.delete(f"/api/versions/{v.pk}").status_code == 204
    assert not Chat.objects.filter(pk=c.pk).exists()     # last version deleted -> chat removed


def test_version_detail_chat_and_share(client_auth, user):
    from reports.models import Chat, ReportVersion, ShareLink
    c = Chat.objects.create(owner=user, tg_chat_id=1, title="A")
    v = ReportVersion.objects.create(owner=user, chat=c, status="done", data={"x": 1})
    j = client_auth.get(f"/api/versions/{v.pk}").json()
    assert j["chat"] == {"id": c.pk, "title": "A", "source": "telegram"} and j["share"] is None
    s = ShareLink.objects.create(version=v, enabled=True, aliases={"1": "Z"})
    assert client_auth.get(f"/api/versions/{v.pk}").json()["share"] == {
        "enabled": True, "token": str(s.token), "aliases": {"1": "Z"}}


def test_done_without_chat_failed_has_no_data(client_auth, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="failed", error_code="x", data={"a": 1})
    j = client_auth.get(f"/api/versions/{v.pk}").json()
    assert j["data"] is None and j["chat"] is None and j["error_code"] == "x"


def test_chats_list_order_excludes_and_isolation(client_auth, user, other_user):
    from reports.models import Chat, ReportVersion
    c1 = Chat.objects.create(owner=user, tg_chat_id=1, title="old")
    c2 = Chat.objects.create(owner=user, tg_chat_id=2, title="new")
    Chat.objects.create(owner=user, tg_chat_id=3, title="empty")
    c4 = Chat.objects.create(owner=other_user, tg_chat_id=4, title="theirs")
    ReportVersion.objects.create(owner=other_user, chat=c4, status="done")
    ReportVersion.objects.create(owner=user, status="failed")  # no chat
    a = ReportVersion.objects.create(owner=user, chat=c1, status="done")
    b1 = ReportVersion.objects.create(owner=user, chat=c2, status="done")
    b2 = ReportVersion.objects.create(owner=user, chat=c2, status="done")
    j = client_auth.get("/api/chats").json()
    assert [c["id"] for c in j] == [c2.pk, c1.pk]
    assert [v["id"] for v in j[0]["versions"]] == [str(b2.pk), str(b1.pk)]
    assert "data" not in j[0]["versions"][0]
    assert [v["id"] for v in j[1]["versions"]] == [str(a.pk)]


def test_chat_patch_validation_and_404(client_auth, user, other_user):
    from reports.models import Chat
    c = Chat.objects.create(owner=user, tg_chat_id=1, title="A")
    o = Chat.objects.create(owner=other_user, tg_chat_id=2, title="B")
    for bad in ["", "   ", "x" * 201, None, 5]:
        r = client_auth.patch(f"/api/chats/{c.pk}", {"title": bad}, format="json")
        assert r.status_code == 400 and r.json() == {"code": "bad_title"}
    assert client_auth.patch(f"/api/chats/{c.pk}", {}, format="json").status_code == 400
    r = client_auth.patch(f"/api/chats/{c.pk}", {"title": "  ok  "}, format="json")
    assert r.json()["title"] == "ok" and r.json()["versions"] == []
    assert client_auth.patch(f"/api/chats/{o.pk}", {"title": "z"}, format="json").status_code == 404
    assert client_auth.delete(f"/api/chats/{o.pk}").status_code == 404


def test_delete_chat_cascades_and_version_keeps_chat(client_auth, user, other_user, tmp_path):
    from reports.models import Chat, ReportVersion
    c = Chat.objects.create(owner=user, tg_chat_id=1, title="A")
    v1 = ReportVersion.objects.create(owner=user, chat=c, status="done")
    f = tmp_path / "u.json"
    f.write_text("{}")
    v2 = ReportVersion.objects.create(owner=user, chat=c, status="processing", upload_path=str(f))
    assert client_auth.delete(f"/api/versions/{v2.pk}").status_code == 204
    assert not f.exists() and Chat.objects.filter(pk=c.pk).exists()
    theirs = ReportVersion.objects.create(owner=other_user, status="done")
    assert client_auth.delete(f"/api/versions/{theirs.pk}").status_code == 404
    assert client_auth.delete(f"/api/chats/{c.pk}").status_code == 204
    assert not ReportVersion.objects.filter(pk=v1.pk).exists()


def test_requires_auth(db):
    from rest_framework.test import APIClient
    assert APIClient().get("/api/chats").status_code in (401, 403)
