import uuid

from django.conf import settings
from django.db import models


class Chat(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="chats")
    source = models.CharField(max_length=16, default="telegram")
    tg_chat_id = models.BigIntegerField()
    title = models.CharField(max_length=200)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["owner", "source", "tg_chat_id"], name="uniq_owner_chat")]


class ReportVersion(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending"
        PROCESSING = "processing"
        DONE = "done"
        FAILED = "failed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="versions")
    chat = models.ForeignKey(Chat, on_delete=models.CASCADE, null=True, related_name="versions")
    status = models.CharField(max_length=12, choices=Status, default=Status.PENDING)
    stage = models.CharField(max_length=12, blank=True)  # parse|count|words|charts
    error_code = models.CharField(max_length=40, blank=True)
    data = models.JSONField(null=True)
    message_count = models.IntegerField(default=0)
    first_date = models.DateField(null=True)
    last_date = models.DateField(null=True)
    upload_path = models.CharField(max_length=500, blank=True)  # cleared after processing
    created_at = models.DateTimeField(auto_now_add=True)


class ShareLink(models.Model):
    version = models.OneToOneField(ReportVersion, on_delete=models.CASCADE, related_name="share")
    token = models.UUIDField(unique=True, default=uuid.uuid4)
    enabled = models.BooleanField(default=False)
    aliases = models.JSONField(default=dict)  # {pid: "Name" | None}
