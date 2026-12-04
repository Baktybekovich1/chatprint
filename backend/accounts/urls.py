from django.urls import path

from accounts import views

urlpatterns = [
    path("csrf", views.csrf),
    path("google", views.google_login),
    path("logout", views.logout_view),
    path("me", views.me),
]
