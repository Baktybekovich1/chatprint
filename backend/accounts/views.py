from django.conf import settings
from django.contrib.auth import get_user_model, login, logout
from django.db import IntegrityError, transaction
from django.http import HttpResponse, JsonResponse
from django.middleware.csrf import get_token
from google.auth.exceptions import TransportError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from rest_framework.authentication import SessionAuthentication
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

User = get_user_model()


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    return Response({"ok": True})


def verify_google_token(credential: str) -> dict:
    """Verify a Google ID token; raises ValueError if it is invalid."""
    return id_token.verify_oauth2_token(
        credential, google_requests.Request(), settings.GOOGLE_CLIENT_ID
    )


def _user_payload(user) -> dict:
    return {"id": user.pk, "email": user.email, "name": user.first_name}


@api_view(["GET"])
@permission_classes([AllowAny])
def csrf(request):
    # Touching the token makes CsrfViewMiddleware set the csrftoken cookie.
    get_token(request)
    return HttpResponse(status=204)


def _invalid_token():
    return Response({"code": "invalid_token"}, status=400)


def _google_login(request):
    credential = request.data.get("credential") if hasattr(request.data, "get") else None
    if not isinstance(credential, str) or not credential:
        return _invalid_token()
    try:
        info = verify_google_token(credential)
    except ValueError:
        return _invalid_token()
    except TransportError:
        return Response({"code": "internal"}, status=503)
    sub = info.get("sub")
    email = info.get("email")
    if info.get("email_verified") is not True or not sub or not email:
        return _invalid_token()
    name = info.get("given_name") or info.get("name") or email.split("@")[0]

    try:
        user = _get_or_create_user(sub, email, name)
    except IntegrityError:
        return _invalid_token()
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return Response(_user_payload(user))


def _get_or_create_user(sub, email, name):
    with transaction.atomic():
        user = User.objects.filter(google_sub=sub).first()
        if user is None:
            # Attach the Google identity to an existing account with the same email.
            user = User.objects.filter(email=email, google_sub__isnull=True).first()
            if user is not None:
                user.google_sub = sub
        if user is None:
            user = User(username="g_" + sub, google_sub=sub)
            user.set_unusable_password()
        user.email = email
        user.first_name = name
        user.save()
    return user


@api_view(["POST"])
@permission_classes([AllowAny])
def google_login(request):
    # Anonymous callers skip DRF's CSRF check, so enforce it explicitly.
    SessionAuthentication().enforce_csrf(request)
    return _google_login(request)


@api_view(["GET", "DELETE"])
@permission_classes([AllowAny])
def me(request):
    if not request.user.is_authenticated:
        if request.method == "GET":
            # Anonymous is a normal state: answer 200/null so the console stays clean.
            return JsonResponse(None, safe=False)
        return Response({"detail": "Authentication required"}, status=403)
    if request.method == "DELETE":
        user = request.user
        logout(request)
        user.delete()
        return HttpResponse(status=204)
    return Response(_user_payload(request.user))


@api_view(["POST"])
@permission_classes([AllowAny])
def logout_view(request):
    logout(request)
    return HttpResponse(status=204)
