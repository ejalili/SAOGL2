from django.db import models
from django.contrib.auth.models import User
from assistants.models import Assistant

class Room(models.Model):
    title = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name="owned_rooms")  # معمولاً استاد
    is_public = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

class RoomRole(models.TextChoices):
    PROFESSOR = "professor", "Professor"
    STUDENT = "student", "Student"
    ADVISOR = "advisor", "Advisor"
    ASSISTANT = "assistant", "Assistant"

class Membership(models.Model):
    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(User, null=True, blank=True, on_delete=models.CASCADE, related_name="room_memberships")
    assistant = models.ForeignKey(Assistant, null=True, blank=True, on_delete=models.CASCADE, related_name="room_memberships")
    role_in_room = models.CharField(max_length=20, choices=RoomRole.choices)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["room", "user"], name="uniq_room_user", condition=models.Q(user__isnull=False)),
            models.UniqueConstraint(fields=["room", "assistant"], name="uniq_room_assistant", condition=models.Q(assistant__isnull=False)),
        ]

    def __str__(self):
        who = self.user.username if self.user else (self.assistant.display_name if self.assistant else "unknown")
        return f"{who} in {self.room.title} as {self.get_role_in_room_display()}"
