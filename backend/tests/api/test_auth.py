from rest_framework.test import APIClient


def test_health():
    assert APIClient().get("/api/health").json() == {"ok": True}
