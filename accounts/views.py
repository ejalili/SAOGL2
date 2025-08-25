from django.shortcuts import render, redirect
from .forms import RegisterForm
import secrets
from django.apps import apps
from django.contrib import messages
from django.contrib.auth import get_user_model, login
from django.contrib.auth.backends import ModelBackend
from django.contrib.auth.models import Group
from django.views import View

User = get_user_model()

def register(request):
    if request.method == "POST":
        form = RegisterForm(request.POST)
        if form.is_valid():
            user = form.save()         # ← پسورد داخل فرم ست می‌شود
            login(request, user)
            return redirect("rooms:list")
    else:
        form = RegisterForm()
    return render(request, "accounts/register.html", {"form": form})

def _get_master_room_url():
    Room = apps.get_model("rooms", "Room")
    room = Room.objects.filter(title="Mastert Chat").first()
    if room:
        from django.urls import reverse
        return reverse("rooms:detail", args=[room.id])
    from django.urls import reverse
    return reverse("rooms:list")


def _ensure_quick_group():
    grp, _ = Group.objects.get_or_create(name="quick_access")
    return grp

class QuickJoinView(View):
    template_name = "accounts/quick_join.html"

    def get(self, request):
        return render(request, self.template_name, {})

    def post(self, request):
        username = (request.POST.get("username") or "").strip()
        if not username:
            messages.error(request, "Please enter a username.")
            return render(request, self.template_name, {"last_username": username})

        if " " in username or len(username) < 2:
            messages.error(request, "Username must be at least 2 characters and contain no spaces.")
            return render(request, self.template_name, {"last_username": username})

        # اگر از قبل وجود دارد، نذاریم با همون اسم وارد شود
        if User.objects.filter(username=username).exists():
            messages.error(request, "This username is taken. Please sign in from the login page.")
            return redirect("login")

        # ساخت کاربر Quick Access
        user = User.objects.create(username=username)
        # پسورد غیرقابل‌استفاده → فقط از همین مسیر وارد می‌شود
        user.set_unusable_password()
        user.save()

        # گروه quick_access
        user.groups.add(_ensure_quick_group())

        # دستیار پیش‌فرض (در صورت نبود)
        try:
            from assistants.models import Assistant
            if not Assistant.objects.filter(owner=user, is_default_for_owner=True).exists():
                Assistant.objects.create(
                    owner=user,
                    display_name="My Assistant",
                    is_default_for_owner=True,
                )
        except Exception:
            pass

        # لاگین سشن
        login(request, user, backend="django.contrib.auth.backends.ModelBackend")

        # اطمینان از عضویت در Mastert Chat
        try:
            Room = apps.get_model("rooms", "Room")
            master = Room.objects.filter(title="Mastert Chat").first()
            if master:
                # نام فیلد M2M را با مدل خودتان تطبیق دهید (members/participants/...)
                # این پروژه Membership دارد؛ عضو کردن از طریق Membership انجام می‌شود
                Membership = apps.get_model("rooms", "Membership")
                Membership.objects.get_or_create(room=master, user=user)
        except Exception:
            pass

        # هدایت
        next_url = request.GET.get("next") or request.POST.get("next")
        if next_url:
            return redirect(next_url)
        return redirect(_get_master_room_url())
