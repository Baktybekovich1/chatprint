from django.contrib import admin
from django.db.models import Count

from .models import User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("email", "date_joined", "last_login", "reports_count", "is_staff")
    list_filter = ("is_staff", "date_joined", "last_login")
    search_fields = ("email",)
    ordering = ("-date_joined",)
    # Never expose password hashes or Google ids; only the staff flags are editable.
    fields = ("email", "date_joined", "last_login", "is_active", "is_staff", "is_superuser")
    readonly_fields = ("email", "date_joined", "last_login")

    def get_queryset(self, request):
        return super().get_queryset(request).annotate(_reports=Count("versions"))

    @admin.display(description="Reports", ordering="_reports")
    def reports_count(self, obj):
        return obj._reports

    def has_add_permission(self, request):
        return False


def _stats():
    from datetime import timedelta

    from django.utils import timezone

    from reports.models import Chat, ReportVersion, ShareLink

    day = timezone.now() - timedelta(days=1)
    week = timezone.now() - timedelta(days=7)
    versions = ReportVersion.objects
    return {
        "users": User.objects.count(),
        "users_week": User.objects.filter(last_login__gte=week).count(),
        "chats": Chat.objects.count(),
        "chats_telegram": Chat.objects.filter(source="telegram").count(),
        "chats_whatsapp": Chat.objects.filter(source="whatsapp").count(),
        "done": versions.filter(status="done").count(),
        "failed": versions.filter(status="failed").count(),
        "active": versions.filter(status__in=["pending", "processing"]).count(),
        "done_day": versions.filter(status="done", created_at__gte=day).count(),
        "done_week": versions.filter(status="done", created_at__gte=week).count(),
        "shares": ShareLink.objects.filter(enabled=True).count(),
    }


_original_index = admin.site.index


def _index(request, extra_context=None):
    return _original_index(request, {**(extra_context or {}), "stats": _stats()})


admin.site.index = _index
admin.site.index_title = "Chatprint"
admin.site.site_header = "Chatprint admin"
admin.site.site_title = "Chatprint admin"
