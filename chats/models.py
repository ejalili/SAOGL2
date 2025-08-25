from django.db import models
from django.contrib.auth.models import User
from assistants.models import Assistant
from rooms.models import Room

class ConversationType(models.TextChoices):
    GROUP = "group", "Group"
    PRIVATE = "private", "Private"

class Conversation(models.Model):
    type = models.CharField(max_length=10, choices=ConversationType.choices)
    room = models.ForeignKey(Room, null=True, blank=True, on_delete=models.CASCADE, related_name="conversations")  # فقط اگر GROUP
    student = models.ForeignKey(User, null=True, blank=True, on_delete=models.CASCADE, related_name="private_conversations")  # فقط اگر PRIVATE
    assistant = models.ForeignKey(Assistant, null=True, blank=True, on_delete=models.CASCADE, related_name="private_conversations")  # فقط اگر PRIVATE
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        if self.type == ConversationType.GROUP:
            return f"Group: {self.room.title if self.room else 'no-room'}"
        return f"Private: {self.student.username if self.student else '?'} ↔ {self.assistant.display_name if self.assistant else '?'}"

class Message(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name="messages")
    sender_user = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="sent_messages")
    sender_assistant = models.ForeignKey(Assistant, null=True, blank=True, on_delete=models.SET_NULL, related_name="sent_assistant_messages")
    content = models.TextField()
    meta = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        who = self.sender_user.username if self.sender_user else (self.sender_assistant.display_name if self.sender_assistant else "unknown")
        return f"{who}: {self.content[:30]}"
