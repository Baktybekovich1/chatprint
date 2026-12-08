import os
import sys
from datetime import timedelta
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent


def _env_bool(name: str, default: bool = False) -> bool:
    return os.environ.get(name, str(int(default))).lower() in ("1", "true", "yes", "on")


DEBUG = _env_bool("DJANGO_DEBUG")


def _secret_key(env, debug: bool, testing: bool) -> str:
    # Insecure fallback only for local debug runs and tests.
    key = env.get("DJANGO_SECRET_KEY")
    if key:
        return key
    if debug or testing:
        return "dev-insecure-key"
    raise ImproperlyConfigured("DJANGO_SECRET_KEY is required")


SECRET_KEY = _secret_key(os.environ, DEBUG, "pytest" in sys.modules)
ALLOWED_HOSTS = [h for h in os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1").split(",") if h]

SITE_URL = os.environ.get("SITE_URL", "http://localhost:5173")
REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")
GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "")
# Created lazily where used, never at import time.
UPLOAD_DIR = os.environ.get("UPLOAD_DIR", "/data/uploads")

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "accounts",
    "reports",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "config" / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ]
        },
    }
]

# SQLite when DATABASE_URL is unset (tests).
DATABASES = {
    "default": dj_database_url.config(
        default=f"sqlite:///{BASE_DIR / 'db.sqlite3'}", conn_max_age=60
    )
}

AUTH_USER_MODEL = "accounts.User"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_TZ = True
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
# TLS terminates at nginx.
X_FRAME_OPTIONS = "DENY"
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

def _renderer_classes(debug: bool) -> list[str]:
    classes = ["rest_framework.renderers.JSONRenderer"]
    if debug:
        classes.append("rest_framework.renderers.BrowsableAPIRenderer")
    return classes


REST_FRAMEWORK = {
    # In production never answer 406 to a browser's Accept: text/html; just serve JSON.
    "DEFAULT_CONTENT_NEGOTIATION_CLASS": (
        "rest_framework.negotiation.DefaultContentNegotiation"
        if DEBUG
        else "config.negotiation.IgnoreClientContentNegotiation"
    ),
    "DEFAULT_RENDERER_CLASSES": _renderer_classes(DEBUG),
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework.authentication.SessionAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
}

SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_TRUSTED_ORIGINS = [SITE_URL]

DATA_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024
# Larger uploads spill to a temp file on disk.
FILE_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024
FILE_UPLOAD_TEMP_DIR = UPLOAD_DIR

CELERY_BROKER_URL = REDIS_URL
CELERY_BEAT_SCHEDULE = {
    "cleanup-uploads": {
        "task": "reports.tasks.cleanup_uploads",
        "schedule": timedelta(minutes=15),
    },
}
# UPLOAD_DIR is created lazily (and mounted as a volume in deploy), so it may not exist at check time.
SILENCED_SYSTEM_CHECKS = ["files.E001"]

# Console logging only; never log request bodies or tracebacks carrying chat text.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {"plain": {"format": "%(asctime)s %(levelname)s %(name)s %(message)s"}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "plain"}},
    "root": {"handlers": ["console"], "level": "INFO"},
    "loggers": {
        "django": {"level": "WARNING"},
        "django.request": {"level": "ERROR"},
        "reports": {"level": "INFO"},
        "accounts": {"level": "INFO"},
        "celery": {"level": "INFO"},
    },
}
