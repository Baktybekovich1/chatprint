from django.contrib import admin
from django.urls import include, path

from accounts.views import health

urlpatterns = [
    # Under /api/ so the shared nginx proxy already routes it to the web container.
    path("api/admin/", admin.site.urls),
    path("api/health", health),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("reports.urls")),
]
