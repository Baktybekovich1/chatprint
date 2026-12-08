from rest_framework import serializers

from .models import Chat, ReportVersion, ShareLink


class VersionListSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReportVersion
        fields = ["id", "status", "created_at", "message_count", "first_date", "last_date"]


class ChatSerializer(serializers.ModelSerializer):
    versions = serializers.SerializerMethodField()

    class Meta:
        model = Chat
        fields = ["id", "title", "source", "created_at", "versions"]

    def get_versions(self, chat):
        # Newest first; sorted in Python so a prefetch cache is reused if present.
        versions = sorted(chat.versions.all(), key=lambda v: v.created_at, reverse=True)
        return VersionListSerializer(versions, many=True).data


class ShareSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShareLink
        fields = ["enabled", "token", "aliases"]


class VersionDetailSerializer(serializers.ModelSerializer):
    chat = serializers.SerializerMethodField()
    share = serializers.SerializerMethodField()
    data = serializers.SerializerMethodField()

    class Meta:
        model = ReportVersion
        fields = [
            "id", "status", "stage", "error_code", "chat", "created_at",
            "message_count", "first_date", "last_date", "data", "share",
        ]

    def get_chat(self, v):
        return {"id": v.chat_id, "title": v.chat.title, "source": v.chat.source} if v.chat_id else None

    def get_share(self, v):
        share = ShareLink.objects.filter(version=v).first()
        return ShareSerializer(share).data if share else None

    def get_data(self, v):
        return v.data if v.status == ReportVersion.Status.DONE else None
