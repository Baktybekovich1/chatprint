from django.urls import path

from . import views

urlpatterns = [
    path("uploads", views.upload),
    path("versions/<uuid:pk>", views.version_detail),
    path("chats", views.chat_list),
    path("chats/<int:pk>", views.chat_detail),
]
