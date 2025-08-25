# rooms/signals.py
from django.apps import apps
from django.contrib.auth import get_user_model
from django.db.models.signals import post_migrate, post_save
from django.dispatch import receiver

from .models import Room, RoomRole
from chats.models import Conversation, ConversationType

User = get_user_model()

MASTER_TITLE = "Mastert Chat"
MASTER_SLUG  = "mastert-chat"


def _room_has_field(field_name: str) -> bool:
    return any(f.name == field_name for f in Room._meta.get_fields())


def _pick_owner():
    """
    یک owner منطقی برای Mastert Chat پیدا کن: اول superuser، بعد staff، بعد اولین کاربر.
    """
    return (
        User.objects.filter(is_superuser=True).first()
        or User.objects.filter(is_staff=True).first()
        or User.objects.first()
    )


def _ensure_master_room(owner_fallback=None):
    """
    اگر Mastert Chat وجود ندارد، با owner مناسب بساز (public).
    خروجی: (room, created_bool)
    """
    # --- پیدا کردن روم موجود (بدون فرض slug) ---
    if _room_has_field("slug"):
        room = Room.objects.filter(slug=MASTER_SLUG).first()
        if not room:
            room = Room.objects.filter(title=MASTER_TITLE).first()
    else:
        room = Room.objects.filter(title=MASTER_TITLE).first()

    if room:
        # اگر slug داریم ولی مقدارش خالیه، ست شه
        if _room_has_field("slug") and not getattr(room, "slug", None):
            room.slug = MASTER_SLUG
            room.save(update_fields=["slug"])
        return room, False

    # اگر هیچ کاربری نداریم و owner فیلد null=False است، نمی‌تونیم الان بسازیم
    owner = owner_fallback or _pick_owner()
    if not owner:
        return None, False

    # --- ساخت روم ---
    create_kwargs = dict(
        title=MASTER_TITLE,
        description="Everyone is here.",
        owner=owner,
        is_public=True,
    )
    if _room_has_field("slug"):
        create_kwargs["slug"] = MASTER_SLUG

    room = Room.objects.create(**create_kwargs)

    # ساخت مکالمهٔ گروهی (ایمن در برابر تکرار)
    Conversation.objects.get_or_create(type=ConversationType.GROUP, room=room)
    return room, True


def _add_user_to_master(room, user):
    """
    کاربر را با نقش مناسب عضو Mastert Chat کن (idempotent).
    """
    Membership = apps.get_model("rooms", "Membership")
    role = RoomRole.PROFESSOR if (user.is_staff or user.is_superuser) else RoomRole.STUDENT
    Membership.objects.get_or_create(
        room=room,
        user=user,
        defaults={"role_in_room": role},
    )


@receiver(post_migrate)
def ensure_master_and_backfill_members(sender, **kwargs):
    """
    بعد از migrate اپ rooms:
      1) Mastert Chat را تضمین کن (اگر حداقل یک User داریم)
      2) تمام کاربران موجود را عضو Mastert Chat کن (idempotent)
    """
    app_name = getattr(sender, "name", "")
    if app_name != "rooms":
        return

    # اگر هنوز هیچ کاربری وجود ندارد و owner اجباری است، ساخت روم را موکول می‌کنیم
    if not User.objects.exists():
        return

    room, _ = _ensure_master_room()
    if not room:
        return

    for u in User.objects.all():
        _add_user_to_master(room, u)


@receiver(post_save, sender=User)
def add_new_user_to_master(sender, instance, created, **kwargs):
    """
    هر کاربر تازه‌ساخته:
      - اگر Mastert Chat نبود، همین حالا با owner = همین کاربر بساز.
      - سپس او را عضو Mastert Chat کن.
    """
    room, _ = _ensure_master_room(owner_fallback=instance)
    if room:
        _add_user_to_master(room, instance)


@receiver(post_save, sender=Room)
def create_group_conversation_for_room(sender, instance, created, **kwargs):
    """
    برای هر Room جدید، یک Conversation گروهی بساز (ایمن در برابر تکرار).
    """
    if created:
        Conversation.objects.get_or_create(
            type=ConversationType.GROUP,
            room=instance,
        )
