import os
import shutil
from datetime import timedelta

from django.conf import settings
from django.core.files.uploadedfile import TemporaryUploadedFile
from django.db import transaction
from django.utils import timezone
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from engine.constants import MAX_UPLOAD_BYTES

from .models import ReportVersion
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
        path = os.path.join(settings.UPLOAD_DIR, f"{v.pk}.json")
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
