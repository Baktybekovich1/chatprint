from django.contrib import admin

from .models import Chat, ReportVersion, ShareLink


@admin.register(Chat)
class ChatAdmin(admin.ModelAdmin):
    list_display = ("title", "owner", "source", "created_at")
    list_filter = ("source", "created_at")
    search_fields = ("title", "owner__email")
    readonly_fields = ("owner", "source", "tg_chat_id", "title", "created_at")
    date_hierarchy = "created_at"


@admin.register(ReportVersion)
class ReportVersionAdmin(admin.ModelAdmin):
    list_display = ("created_at", "owner", "chat", "status", "stage", "error_code", "message_count")
    list_filter = ("status", "error_code", "chat__source", "created_at")
    search_fields = ("owner__email", "chat__title")
    date_hierarchy = "created_at"
    # `data` (word lists) and `upload_path` are intentionally not shown.
    fields = ("owner", "chat", "status", "stage", "error_code", "message_count", "first_date", "last_date", "created_at")
    readonly_fields = fields

    def has_add_permission(self, request):
        return False


@admin.register(ShareLink)
class ShareLinkAdmin(admin.ModelAdmin):
    list_display = ("version", "enabled")
    list_filter = ("enabled",)
    # Token and name aliases are not shown.
    fields = ("version", "enabled")
    readonly_fields = ("version",)

    def has_add_permission(self, request):
        return False
