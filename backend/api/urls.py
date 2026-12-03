from django.urls import path
from . import views

urlpatterns = [
    path("health/", views.health),
    path("feedback/", views.feedback),
    path("transcribe/", views.transcribe_audio),
    path("followup/", views.followup),
]