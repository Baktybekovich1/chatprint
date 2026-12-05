import pathlib

import pytest
from rest_framework.test import APIClient


@pytest.fixture
def user(db, django_user_model):
    return django_user_model.objects.create_user(
        username="u1", email="u1@example.com", password="pw"
    )


@pytest.fixture
def other_user(db, django_user_model):
    return django_user_model.objects.create_user(
        username="u2", email="u2@example.com", password="pw"
    )


@pytest.fixture
def client_auth(user):
    client = APIClient(enforce_csrf_checks=False)
    client.force_login(user)
    return client


@pytest.fixture
def settings_tmp_upload(settings, tmp_path) -> pathlib.Path:
    settings.UPLOAD_DIR = str(tmp_path)
    return tmp_path


@pytest.fixture
def celery_eager(settings):
    settings.CELERY_TASK_ALWAYS_EAGER = True
