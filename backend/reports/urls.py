from django.urls import path

from . import views

urlpatterns = [
    path("uploads", views.upload),
]
