import pytest
from django.core.exceptions import ImproperlyConfigured

from config.settings import _secret_key


def test_secret_key_from_env():
    assert _secret_key({"DJANGO_SECRET_KEY": "k"}, False, False) == "k"


def test_secret_key_fallback_debug_or_tests():
    assert _secret_key({}, True, False)
    assert _secret_key({}, False, True)


def test_secret_key_required_in_production():
    with pytest.raises(ImproperlyConfigured):
        _secret_key({}, False, False)


def test_logging_configured():
    from config.settings import LOGGING
    assert LOGGING["root"]["level"] == "INFO"
    assert {"django", "django.request", "reports", "accounts", "celery"} <= set(LOGGING["loggers"])


def test_renderers_json_only_in_production():
    from config.settings import _renderer_classes

    assert _renderer_classes(False) == ["rest_framework.renderers.JSONRenderer"]
    assert "rest_framework.renderers.BrowsableAPIRenderer" in _renderer_classes(True)


def test_health_json_for_html_accept():
    from rest_framework.test import APIClient

    r = APIClient().get("/api/health", HTTP_ACCEPT="text/html")
    assert r.status_code == 200
    assert r["Content-Type"].startswith("application/json")
