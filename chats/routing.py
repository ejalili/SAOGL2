from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r"^ws/rooms/(?P<room_id>\d+)/$", consumers.GroupChatConsumer.as_asgi()),
    re_path(r"^ws/private/(?P<conversation_id>\d+)/$", consumers.PrivateChatConsumer.as_asgi()),  # NEW
]
