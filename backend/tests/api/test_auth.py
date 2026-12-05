from rest_framework.test import APIClient


def test_health():
    assert APIClient().get("/api/health").json() == {"ok": True}
from unittest.mock import patch

INFO = {"sub": "g-1", "email": "a@x.kg", "given_name": "Akai", "email_verified": True}


@patch("accounts.views.verify_google_token", return_value=INFO)
def test_google_login_creates_and_reuses_user(_v, client, db):
    r = client.post("/api/auth/google", {"credential": "t"}, content_type="application/json")
    assert r.status_code == 200 and r.json()["email"] == "a@x.kg"
    client.post("/api/auth/google", {"credential": "t"}, content_type="application/json")
    from accounts.models import User

    assert User.objects.count() == 1
    assert client.get("/api/auth/me").json()["name"] == "Akai"


@patch("accounts.views.verify_google_token", side_effect=ValueError("bad"))
def test_google_login_invalid(_v, client, db):
    r = client.post("/api/auth/google", {"credential": "t"}, content_type="application/json")
    assert r.status_code == 400 and r.json() == {"code": "invalid_token"}


def test_me_anonymous_is_null(client, db):
    r = client.get("/api/auth/me")
    assert r.status_code == 200 and r.json() is None


def test_delete_me_requires_login(client, db):
    assert client.delete("/api/auth/me").status_code == 403


def test_delete_account(client_auth, user):
    assert client_auth.delete("/api/auth/me").status_code == 204
    from accounts.models import User

    assert not User.objects.filter(pk=user.pk).exists()


def test_google_login_enforces_csrf(db):
    from django.test import Client

    c = Client(enforce_csrf_checks=True)
    r = c.post("/api/auth/google", {"credential": "t"}, content_type="application/json")
    assert r.status_code == 403
    assert c.get("/api/auth/csrf").status_code == 204
    assert "csrftoken" in c.cookies


@patch("accounts.views.verify_google_token", return_value={**INFO, "sub": "g-2"})
def test_google_login_integrity_error_is_invalid_token(_v, client, db):
    from django.db import IntegrityError
    with patch("accounts.views.User.save", side_effect=IntegrityError("dup")):
        r = client.post("/api/auth/google", {"credential": "t"}, content_type="application/json")
    assert r.status_code == 400 and r.json() == {"code": "invalid_token"}


def test_google_login_transport_error_is_503(client, db):
    from google.auth.exceptions import TransportError
    with patch("accounts.views.verify_google_token", side_effect=TransportError("down")):
        r = client.post("/api/auth/google", {"credential": "t"}, content_type="application/json")
    assert r.status_code == 503 and r.json() == {"code": "internal"}
