# chats/consumers.py
import json
import asyncio
from typing import List, Dict

from channels.generic.websocket import AsyncWebsocketConsumer
from django.contrib.auth.models import AnonymousUser
from asgiref.sync import sync_to_async

from .models import Conversation, Message, ConversationType
from assistants.models import Assistant
from assistants.services.llm import generate_reply

# -----------------------------
# Group (Room) Chat
# -----------------------------
class GroupChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_id = int(self.scope["url_route"]["kwargs"]["room_id"])
        self.room_group_name = f"chat_{self.room_id}"

        # (اختیاری، اما مفید) کنترل دسترسی: مالک یا عضو روم؟
        if not await self._user_in_room(self.room_id):
            await self.close()
            return

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

    async def receive(self, text_data):
        data = json.loads(text_data)
        message = (data.get("message") or "").strip()

        # محدودیت ساده‌ی طول پیام
        if not message:
            return
        if len(message) > 4000:
            message = message[:4000] + "…"

        user = self.scope.get("user")
        username = "Anonymous"
        if user and not isinstance(user, AnonymousUser) and user.is_authenticated:
            username = user.username
            # دوباره کنترل دسترسی قبل از ذخیره
            if not await self._user_in_room(self.room_id):
                return
            await self._save_group_message(user.id, self.room_id, message)
        else:
            # اجازه‌ی چت ناشناس در گروه نمی‌دهیم
            return

        await self.channel_layer.group_send(
            self.room_group_name,
            {"type": "chat_message", "user": username, "message": message},
        )

    async def chat_message(self, event):
        await self.send(text_data=json.dumps({
            "user": event["user"],
            "message": event["message"],
        }))

    # ---- DB helpers
    @sync_to_async
    def _save_group_message(self, user_id: int, room_id: int, content: str):
        try:
            convo = Conversation.objects.get(type=ConversationType.GROUP, room_id=room_id)
            Message.objects.create(conversation=convo, sender_user_id=user_id, content=content)
        except Conversation.DoesNotExist:
            pass

    @sync_to_async
    def _user_in_room(self, room_id: int) -> bool:
        # مالک یا عضو بودن را بررسی کن
        from rooms.models import Room, Membership
        user = self.scope.get("user")
        if not user or not user.is_authenticated:
            return False
        return (
            Room.objects.filter(id=room_id, owner_id=user.id).exists()
            or Membership.objects.filter(room_id=room_id, user_id=user.id).exists()
        )


# -----------------------------
# Private (Student ↔ Assistant) Chat
# -----------------------------
class PrivateChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.conversation_id = int(self.scope["url_route"]["kwargs"]["conversation_id"])
        self.group_name = f"priv_{self.conversation_id}"

        if not await self._user_can_join(self.conversation_id):
            await self.close()
            return

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive(self, text_data):
        data = json.loads(text_data)
        message = (data.get("message") or "").strip()

        if not message:
            return
        if len(message) > 4000:
            message = message[:4000] + "…"

        user = self.scope.get("user")
        if user and not isinstance(user, AnonymousUser) and user.is_authenticated:
            # ذخیره پیام کاربر
            await self._save_user_message(user.id, self.conversation_id, message)

            # پخش پیام کاربر
            await self.channel_layer.group_send(
                self.group_name,
                {"type": "private_message", "user": user.username, "message": message},
            )

            # روشن کردن «در حال تایپ»
            await self.channel_layer.group_send(
                self.group_name,
                {"type": "private_typing", "on": True, "by": "assistant"},
            )

            # فراخوانی LLM در پس‌زمینه
            asyncio.create_task(self._llm_and_broadcast(self.conversation_id))
        else:
            # ناشناس اجازه ندارد
            return

    async def private_message(self, event):
        await self.send(text_data=json.dumps({
            "user": event["user"],
            "message": event["message"],
        }))

    async def private_typing(self, event):
        await self.send(text_data=json.dumps({
            "_meta": "typing",
            "on": bool(event.get("on")),
            "by": event.get("by", "assistant"),
        }))

    # ---------- background task ----------
    async def _llm_and_broadcast(self, conversation_id: int):
        assistant = None
        try:
            convo = await self._get_private_convo(conversation_id)
            if not convo:
                return
            assistant = await self._get_assistant(convo.assistant_id)
            history = await self._build_history(conversation_id, limit=12)

            system_prompt = assistant.system_prompt or "You are a supportive private assistant for a student."
            provider = assistant.provider or "openai"
            api_config = assistant.api_config or {}
            temperature = assistant.temperature or 0.4
            token_limit = assistant.token_limit or 500

            reply = await generate_reply(
                provider=provider,
                api_config=api_config,
                system_prompt=system_prompt,
                messages=history,
                temperature=temperature,
                max_tokens=token_limit,
            )
        except Exception as e:
            reply = f"(assistant error) {e}"
        finally:
            # خاموش کردن تایپینگ حتی اگر خطا رخ دهد
            await self.channel_layer.group_send(
                self.group_name,
                {"type": "private_typing", "on": False, "by": "assistant"},
            )

        # اگر assistant به هر دلیل بدست نیامد
        display_name = (assistant.display_name if assistant else "Assistant")

        # ذخیره و پخش پاسخ دستیار
        await self._save_assistant_message(assistant.id if assistant else None, conversation_id, reply)
        await self.channel_layer.group_send(
            self.group_name,
            {"type": "private_message", "user": display_name, "message": reply},
        )

    # ---------- DB helpers ----------
    @sync_to_async
    def _user_can_join(self, conversation_id: int) -> bool:
        try:
            convo = Conversation.objects.get(id=conversation_id, type=ConversationType.PRIVATE)
            u = self.scope.get("user")
            return bool(u and u.is_authenticated and convo.student_id == u.id)
        except Conversation.DoesNotExist:
            return False

    @sync_to_async
    def _get_private_convo(self, conversation_id: int):
        try:
            return Conversation.objects.select_related("assistant", "student").get(
                id=conversation_id, type=ConversationType.PRIVATE
            )
        except Conversation.DoesNotExist:
            return None

    @sync_to_async
    def _get_assistant(self, assistant_id: int):
        return Assistant.objects.get(id=assistant_id)

    @sync_to_async
    def _build_history(self, conversation_id: int, limit: int = 12) -> List[Dict[str, str]]:
        msgs = (
            Message.objects.filter(conversation_id=conversation_id)
            .select_related("sender_user", "sender_assistant")
            .order_by("-created_at")[:limit]
        )
        out: List[Dict[str, str]] = []
        for m in reversed(list(msgs)):
            if m.sender_user_id:
                out.append({"role": "user", "content": m.content})
            elif m.sender_assistant_id:
                out.append({"role": "assistant", "content": m.content})
        return out

    @sync_to_async
    def _save_user_message(self, user_id: int, conversation_id: int, content: str):
        Message.objects.create(conversation_id=conversation_id, sender_user_id=user_id, content=content)

    @sync_to_async
    def _save_assistant_message(self, assistant_id: int | None, conversation_id: int, content: str):
        Message.objects.create(conversation_id=conversation_id, sender_assistant_id=assistant_id, content=content)
