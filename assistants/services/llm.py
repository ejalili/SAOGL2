# assistants/services/llm.py
import os
import httpx
from typing import List, Dict
from django.conf import settings

def _normalize_provider(name: str) -> str:
    # "OPEN AI" -> "openai", "Open-AI" -> "openai"
    return (name or "").lower().replace(" ", "").replace("-", "").strip()

def _get_api_key(api_config: dict) -> str:
    # اول از api_config بخوان، بعد از settings/env
    return (api_config or {}).get("api_key") or getattr(settings, "OPENAI_API_KEY", "") or os.getenv("OPENAI_API_KEY", "")

async def generate_reply(provider: str, api_config: dict, system_prompt: str,
                         messages: List[Dict[str, str]], temperature: float = 0.4, max_tokens: int = 500) -> str:
    provider = _normalize_provider(provider)
    api_key = _get_api_key(api_config)

    # اگر هنوز کلید نداریم، mock
    if not api_key:
        user_utt = next((m["content"] for m in reversed(messages) if m["role"] == "user"), "")
        return f"(dev mock) You said: {user_utt}"

    # ---- OpenAI
    if provider in ("openai", "gpt", "oai"):
        model = (api_config or {}).get("model", "gpt-4o-mini")
        payload = {
            "model": model,
            "messages": [{"role": "system", "content": system_prompt}] + messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        headers = {"Authorization": f"Bearer {api_key}"}
        async with httpx.AsyncClient(timeout=30.0) as client:
            r = await client.post("https://api.openai.com/v1/chat/completions", json=payload, headers=headers)
            r.raise_for_status()
            data = r.json()
            return data["choices"][0]["message"]["content"].strip()

    # ---- DeepSeek (OpenAI-compatible style)
    if provider in ("deepseek",):
        base = (api_config or {}).get("base_url", "https://api.deepseek.com/v1")
        model = (api_config or {}).get("model", "deepseek-chat")
        payload = {
            "model": model,
            "messages": [{"role": "system", "content": system_prompt}] + messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        headers = {"Authorization": f"Bearer {api_key}"}
        async with httpx.AsyncClient(timeout=30.0) as client:
            r = await client.post(f"{base}/chat/completions", json=payload, headers=headers)
            r.raise_for_status()
            data = r.json()
            return data["choices"][0]["message"]["content"].strip()

    # ---- Gemini (اینجا ساده‌سازی شده)
    if provider in ("gemini", "google"):
        user_utt = next((m["content"] for m in reversed(messages) if m["role"] == "user"), "")
        return f"(gemini mock) I received: {user_utt}"

    # پیش‌فرض: mock
    user_utt = next((m["content"] for m in reversed(messages) if m["role"] == "user"), "")
    return f"(mock) {user_utt}"
