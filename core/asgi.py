# core/asgi.py
import os
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")

# 1) اپ‌ها را زود لود کن تا import های بعدی (routing/consumers) امن شوند
import django
django.setup()

# 2) حالا می‌توانیم safely بقیه را import کنیم
from django.core.asgi import get_asgi_application
from django.contrib.staticfiles.handlers import ASGIStaticFilesHandler
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack
import chats.routing

# 3) ساخت اپلیکیشن HTTP (با سرو استاتیک در dev)
django_asgi_app = get_asgi_application()
django_asgi_app = ASGIStaticFilesHandler(django_asgi_app)

# 4) اپلیکیشن نهایی ASGI
application = ProtocolTypeRouter({
    "http": django_asgi_app,
    "websocket": AuthMiddlewareStack(
        URLRouter(chats.routing.websocket_urlpatterns)
    ),
})
