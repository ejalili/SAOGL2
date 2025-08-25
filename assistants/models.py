from django.db import models
from django.contrib.auth.models import User

class AssistantType(models.TextChoices):
    LLM = "llm", "LLM"
    HUMAN = "human", "Human"

class Assistant(models.Model):
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name="assistants")
    display_name = models.CharField(max_length=100)
    type = models.CharField(max_length=10, choices=AssistantType.choices, default=AssistantType.LLM)

    # --- NEW: optional LLM config ---
    provider = models.CharField(max_length=50, blank=True, default="")      # e.g. "openai", "deepseek", "gemini"
    system_prompt = models.TextField(blank=True, default="")
    temperature = models.FloatField(blank=True, null=True)                  # e.g. 0.4
    token_limit = models.IntegerField(blank=True, null=True)                # e.g. 500
    api_config = models.JSONField(blank=True, default=dict)                 # {"api_key":"...", "model":"gpt-4o-mini", "base_url":"..."}

    is_default_for_owner = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.display_name} ({self.get_type_display()})"
