from django.urls import path
from . import views
from .views import QuickJoinView

app_name = "accounts"
urlpatterns = [
    path("register/", views.register, name="register"),
    path("quick-join/", QuickJoinView.as_view(), name="quick_join"),
]
