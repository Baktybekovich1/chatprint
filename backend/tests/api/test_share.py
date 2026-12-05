DATA = {"schema": 1, "meta": {"chat_id": 5, "chat_name": "Aiperi",
        "participants": [{"id": "user1", "name": "Akai"}, {"id": "user2", "name": "Aiperi"}]}, "sections": {}}


def test_apply_aliases():
    from reports.services import apply_aliases
    out = apply_aliases(DATA, {"user1": "Я", "user2": None})
    assert [p["name"] for p in out["meta"]["participants"]] == ["Я", "#2"]
    assert DATA["meta"]["participants"][0]["name"] == "Akai"       # original untouched


def test_share_flow(client_auth, client, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="done", data=DATA)
    r = client_auth.put(f"/api/versions/{v.pk}/share", {"enabled": True, "aliases": {"user2": "Она"}}, format="json")
    token = r.json()["token"]
    pub = client.get(f"/api/public/{token}").json()["data"]
    assert pub["meta"]["participants"][1]["name"] == "Она" and "chat_id" not in pub["meta"]
    client_auth.put(f"/api/versions/{v.pk}/share", {"enabled": False, "aliases": {}}, format="json")
    assert client.get(f"/api/public/{token}").status_code == 404
    r2 = client_auth.put(f"/api/versions/{v.pk}/share", {"enabled": True, "aliases": {}}, format="json")
    assert r2.json()["token"] == token                               # same token after re-enable


def test_share_validation(client_auth, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="done", data=DATA)
    r = client_auth.put(f"/api/versions/{v.pk}/share", {"enabled": True, "aliases": {"user9": "x"}}, format="json")
    assert r.status_code == 400 and r.json() == {"code": "bad_alias"}
    p = ReportVersion.objects.create(owner=user, status="processing")
    assert client_auth.put(f"/api/versions/{p.pk}/share", {"enabled": True, "aliases": {}}, format="json").status_code == 409


def test_unknown_token_404(client, db):
    assert client.get("/api/public/00000000-0000-0000-0000-000000000000").status_code == 404


def test_alias_value_rules(client_auth, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="done", data=DATA)
    url = f"/api/versions/{v.pk}/share"
    for bad in ["", "   ", "x" * 41, 5]:
        r = client_auth.put(url, {"enabled": True, "aliases": {"user1": bad}}, format="json")
        assert r.status_code == 400 and r.json() == {"code": "bad_alias"}
    assert client_auth.put(url, {"enabled": True, "aliases": []}, format="json").json() == {"code": "bad_alias"}
    r = client_auth.put(url, {"enabled": "yes", "aliases": {}}, format="json")
    assert r.status_code == 400 and r.json() == {"code": "bad_request"}
    r = client_auth.put(url, {"enabled": True, "aliases": {"user1": "  Я  "}}, format="json")
    assert r.json()["aliases"] == {"user1": "Я"}


def test_share_owner_only(client_auth, other_user, client, db):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=other_user, status="done", data=DATA)
    r = client_auth.put(f"/api/versions/{v.pk}/share", {"enabled": True, "aliases": {}}, format="json")
    assert r.status_code == 404


def test_public_hidden_participant_drops_chat_name(client_auth, client, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="done", data=DATA)
    token = client_auth.put(f"/api/versions/{v.pk}/share", {"enabled": True, "aliases": {"user2": None}},
                            format="json").json()["token"]
    pub = client.get(f"/api/public/{token}").json()["data"]
    assert pub["meta"]["participants"][1]["name"] == "#2" and pub["meta"]["chat_name"] is None


def _share(client_auth, v, body):
    return client_auth.put(f"/api/versions/{v.pk}/share", body, format="json")


def test_public_string_alias_drops_chat_name(client_auth, client, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="done", data=DATA)
    token = _share(client_auth, v, {"enabled": True, "aliases": {"user2": "Она"}}).json()["token"]
    assert client.get(f"/api/public/{token}").json()["data"]["meta"]["chat_name"] is None


def test_public_no_aliases_keeps_chat_name(client_auth, client, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="done", data=DATA)
    token = _share(client_auth, v, {"enabled": True, "aliases": {}}).json()["token"]
    assert client.get(f"/api/public/{token}").json()["data"]["meta"]["chat_name"] == "Aiperi"


def test_public_404_when_version_not_done(client_auth, client, user):
    from reports.models import ReportVersion, ShareLink
    v = ReportVersion.objects.create(owner=user, status="done", data=DATA)
    token = _share(client_auth, v, {"enabled": True, "aliases": {}}).json()["token"]
    ReportVersion.objects.filter(pk=v.pk).update(status="processing")
    assert ShareLink.objects.get(version=v).enabled
    assert client.get(f"/api/public/{token}").status_code == 404


def test_share_put_without_aliases_keeps_them(client_auth, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="done", data=DATA)
    _share(client_auth, v, {"enabled": True, "aliases": {"user2": "Она"}})
    r = _share(client_auth, v, {"enabled": False})
    assert r.json()["aliases"] == {"user2": "Она"}
    r = _share(client_auth, v, {"enabled": True, "aliases": {}})
    assert r.json()["aliases"] == {}
