import os
import shutil
from datetime import timedelta

from django.conf import settings
from django.core.files.uploadedfile import TemporaryUploadedFile
from django.db import transaction
from django.db.models import Max
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.decorators import api_view, authentication_classes, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from engine.constants import MAX_UPLOAD_BYTES

from .models import Chat, ReportVersion, ShareLink
from .serializers import ChatSerializer, VersionDetailSerializer
from .services import apply_aliases
from .tasks import analyze_version

DAILY_LIMIT = 20


@api_view(["POST"])
@parser_classes([MultiPartParser])
def upload(request):
    # Django's temp-file upload handler writes into FILE_UPLOAD_TEMP_DIR (= UPLOAD_DIR)
    # while parsing, so the directory must exist before request.data/FILES is touched.
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    # Cheap checks first so a busy/limited user doesn't upload a huge body for nothing.
    user = request.user
    if ReportVersion.objects.filter(
        owner=user, status__in=[ReportVersion.Status.PENDING, ReportVersion.Status.PROCESSING]
    ).exists():
        return Response({"code": "busy"}, status=429)
    since = timezone.now() - timedelta(hours=24)
    if ReportVersion.objects.filter(owner=user, created_at__gte=since).count() >= DAILY_LIMIT:
        return Response({"code": "daily_limit"}, status=429)

    f = request.FILES.get("file")
    if f is None:
        return Response({"code": "no_file"}, status=400)
    if f.size > MAX_UPLOAD_BYTES:
        return Response({"code": "too_large"}, status=413)

    with transaction.atomic():
        v = ReportVersion.objects.create(owner=user)
        path = os.path.join(settings.UPLOAD_DIR, f"{v.pk}.upload")
        if isinstance(f, TemporaryUploadedFile):
            shutil.move(f.temporary_file_path(), path)
        else:
            with open(path, "wb") as out:
                for chunk in f.chunks():
                    out.write(chunk)
        v.upload_path = path
        v.save(update_fields=["upload_path"])
        transaction.on_commit(lambda: analyze_version.delay(str(v.pk)))
    return Response({"version_id": str(v.pk)}, status=202)


def _remove_file(path):
    if path:
        try:
            os.remove(path)
        except OSError:
            pass


@api_view(["GET", "DELETE"])
def version_detail(request, pk):
    v = get_object_or_404(ReportVersion.objects.select_related("chat"), pk=pk, owner=request.user)
    if request.method == "GET":
        return Response(VersionDetailSerializer(v).data)
    # A running task tolerates the row disappearing; just drop the upload file too.
    with transaction.atomic():
        chat = v.chat
        upload_path = v.upload_path
        v.delete()
        if chat is not None and not chat.versions.exists():
            chat.delete()
    _remove_file(upload_path)
    return Response(status=204)


def _chats_for(user):
    return (
        Chat.objects.filter(owner=user, versions__isnull=False)
        .annotate(last_version_at=Max("versions__created_at"))
        .order_by("-last_version_at", "-pk")
        .prefetch_related("versions")
    )


@api_view(["GET"])
def chat_list(request):
    return Response(ChatSerializer(_chats_for(request.user), many=True).data)


@api_view(["PATCH", "DELETE"])
def chat_detail(request, pk):
    chat = get_object_or_404(Chat, pk=pk, owner=request.user)
    if request.method == "DELETE":
        chat.delete()
        return Response(status=204)
    title = request.data.get("title") if hasattr(request.data, "get") else None
    title = title.strip() if isinstance(title, str) else ""
    if not 1 <= len(title) <= 200:
        return Response({"code": "bad_title"}, status=400)
    chat.title = title
    chat.save(update_fields=["title"])
    return Response(ChatSerializer(chat).data)


def _valid_aliases(aliases, data):
    """Return cleaned aliases, or None if invalid (unknown id, bad type, bad length)."""
    if not isinstance(aliases, dict):
        return None
    known = {p.get("id") for p in ((data or {}).get("meta") or {}).get("participants", [])}
    clean = {}
    for pid, val in aliases.items():
        if pid not in known:
            return None
        if val is not None:
            if not isinstance(val, str):
                return None
            val = val.strip()
            if not 1 <= len(val) <= 40:
                return None
        clean[pid] = val
    return clean


@api_view(["PUT"])
def version_share(request, pk):
    v = get_object_or_404(ReportVersion, pk=pk, owner=request.user)
    if v.status != ReportVersion.Status.DONE:
        return Response({"code": "not_ready"}, status=409)
    body = request.data if hasattr(request.data, "get") else {}
    enabled = body.get("enabled")
    if not isinstance(enabled, bool):
        return Response({"code": "bad_request"}, status=400)
    share, _ = ShareLink.objects.get_or_create(version=v)
    share.enabled = enabled
    # A missing "aliases" key keeps the stored ones; an explicit {} clears them.
    if "aliases" in body:
        aliases = _valid_aliases(body["aliases"], v.data)
        if aliases is None:
            return Response({"code": "bad_alias"}, status=400)
        share.aliases = aliases
    share.save(update_fields=["enabled", "aliases"])
    return Response({"enabled": share.enabled, "token": str(share.token), "aliases": share.aliases})


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def public_report(request, token):
    share = get_object_or_404(
        ShareLink.objects.select_related("version"),
        token=token, enabled=True, version__status=ReportVersion.Status.DONE,
    )
    data = apply_aliases(share.version.data, share.aliases)
    data["meta"].pop("chat_id", None)
    # Renaming or hiding a participant must also hide the chat name (usually the other person's name).
    original = {p.get("id"): p.get("name") for p in share.version.data["meta"]["participants"]}
    if any(a is None or a != original.get(pid) for pid, a in share.aliases.items()):
        data["meta"]["chat_name"] = None
    return Response({"data": data})
