import requests
from django.core.files.base import ContentFile
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth import get_user_model
from .models import Profile

User = get_user_model()

@receiver(post_save, sender=User)
def create_profile_and_avatar(sender, instance, created, **kwargs):
    if not created:
        return
    profile, _ = Profile.objects.get_or_create(user=instance)
    if profile.avatar:
        return
    url = f"https://robohash.org/{instance.username}.png?size=128x128&set=set3"
    try:
        r = requests.get(url, timeout=10)
        r.raise_for_status()
        profile.avatar.save(
            f"avatar_{instance.username}.png",
            ContentFile(r.content),
            save=True
        )
    except Exception:
        pass
