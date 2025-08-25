from django.contrib.auth.decorators import login_required
from django.shortcuts import render, get_object_or_404, redirect
from django.urls import reverse
from django.db.models import Q

from django.contrib.auth import get_user_model
User = get_user_model()

from .models import Room, Membership
from chats.models import Conversation, ConversationType, Message


# --- Helpers ---------------------------------------------------------

def is_quick(user: User) -> bool:
    """
    کاربر Quick Access کسی است که در گروه 'quick_access' باشد.
    """
    return user.is_authenticated and user.groups.filter(name="quick_access").exists()


def _get_master_room():
    """
    Mastert Chat را بر اساس slug یا title پیدا کن.
    """
    return Room.objects.filter(slug="mastert-chat").first() or Room.objects.filter(title="Mastert Chat").first()


def _get_master_room_url() -> str:
    room = _get_master_room()
    if room:
        return reverse("rooms:detail", args=[room.id])
    return reverse("rooms:list")


# --- Views -----------------------------------------------------------

@login_required
def room_list(request):
    """
    روم‌هایی که کاربر مالک است یا عضو است.
    برای کاربران Quick Access هم همین منطق باعث می‌شود صرفاً Mastert (یا روم‌هایی که عمداً عضو شده‌اند) دیده شوند.
    """
    rooms = (
        Room.objects
        .filter(Q(owner=request.user) | Q(memberships__user=request.user))
        .distinct()
    )
    return render(request, "rooms/list.html", {"rooms": rooms})


@login_required
def room_detail(request, room_id):
    room = get_object_or_404(Room, id=room_id)

    # دسترسی: مالک یا عضو
    is_owner = (room.owner_id == request.user.id)
    is_member = Membership.objects.filter(room=room, user=request.user).exists()

    if not (is_owner or is_member):
        # برای کاربران Quick Access: به Mastert Chat بفرست
        if is_quick(request.user):
            return redirect(_get_master_room_url())
        # برای سایر کاربران: مثل قبل به لیست روم‌ها برگرد
        return redirect("rooms:list")

    # فهرست روم‌های ستون چپ (آنهایی که کاربر مالک یا عضوشان است)
    rooms_all = (
        Room.objects
        .filter(Q(owner=request.user) | Q(memberships__user=request.user))
        .distinct()
    )

    # ---------- مکالمه گروهی + پیام‌های گروهی ----------
    group_convo, _ = Conversation.objects.get_or_create(
        type=ConversationType.GROUP, room=room
    )
    messages = (
        Message.objects.filter(conversation=group_convo)
        .select_related("sender_user", "sender_assistant")
        .order_by("created_at")
    )

    # ---------- مکالمه خصوصی دانشجو ----------
    private_convo = (
        Conversation.objects
        .filter(type=ConversationType.PRIVATE, student=request.user)
        .select_related("assistant")
        .first()
    )

    private_messages = []
    older_exists = False

    if private_convo:
        base_qs = Message.objects.filter(conversation=private_convo).order_by("-id")
        last_page = list(base_qs[:20])                  # نزولی
        private_messages = list(reversed(last_page))    # برای نمایش، قدیمی‌تر بالا

        if private_messages:
            first_id = private_messages[0].id
            older_exists = base_qs.filter(id__lt=first_id).exists()

    return render(
        request,
        "rooms/detail.html",
        {
            "room": room,
            "rooms": rooms_all,
            "messages": messages,               # پیام‌های گروهی
            "private_convo": private_convo,
            "private_messages": private_messages,
            "older_exists": older_exists,       # کنترل دکمه Load older
        },
    )
