from django.contrib.auth.models import User
from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver

class UserRole(models.TextChoices):
    PROFESSOR = "professor", "Professor"
    STUDENT = "student", "Student"
    ADVISOR = "advisor", "Advisor"
    PERSONAL_ASSISTANT = "pa", "Personal Assistant"
    ADMIN = "admin", "Admin"

class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    role = models.CharField(max_length=32, choices=UserRole.choices, default=UserRole.STUDENT)
    is_llm = models.BooleanField(default=False)  # انسان/LLM بودن
    avatar = models.ImageField(upload_to="avatars/", blank=True, null=True)  # NEW

    def __str__(self):
        return f"{self.user.username} ({self.get_role_display()})"

@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        Profile.objects.create(user=instance)
       
        try:
            from assistants.models import Assistant, AssistantType
            from chats.models import Conversation, ConversationType
        except Exception:
            return  

        pa = Assistant.objects.create(
            owner=instance,
            display_name=f"{instance.username} PA",
            type=AssistantType.LLM,
            is_default_for_owner=True,
        )
        Conversation.objects.get_or_create(
            type=ConversationType.PRIVATE,
            student=instance,
            assistant=pa,
        )
