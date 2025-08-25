from django.contrib import admin
from .models import Conversation, Message

@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ("type", "room", "student", "assistant", "created_at")
    list_filter = ("type",)
    search_fields = ("room__title", "student__username", "assistant__display_name")

@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("conversation", "created_at", "short_content")
    search_fields = ("content",)

    def short_content(self, obj):
        return (obj.content[:60] + "…") if len(obj.content) > 60 else obj.content
