from django.urls import path
from . import views

app_name = "chats"
urlpatterns = [
    path("private/", views.private_chat_list, name="private_list"),
    path("private/<int:conversation_id>/", views.private_chat_detail, name="private_detail"),
    
    # API برای بارگذاری پیام‌های قدیمی (paginate)
    path("private/<int:convo_id>/chunk/", views.private_messages_chunk, name="private_chunk"), 
]
