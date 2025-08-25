# assistants/admin.py
from django.contrib import admin
from .models import Assistant

@admin.register(Assistant)
class AssistantAdmin(admin.ModelAdmin):
    list_display = ("display_name", "owner", "type", "provider", "is_default_for_owner")
    list_filter = ("type", "provider", "is_default_for_owner")
    search_fields = ("display_name", "owner__username")
    fieldsets = (
        ("Basic", {
            "fields": ("owner", "display_name", "type", "is_default_for_owner")
        }),
        ("LLM Settings", {
            "fields": ("provider", "system_prompt", "temperature", "token_limit", "api_config"),
            "classes": ("collapse",),
        }),
    )
