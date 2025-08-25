from django.contrib.auth.decorators import login_required
from django.shortcuts import render, get_object_or_404, redirect
from .models import Conversation, ConversationType, Message
from django.http import JsonResponse, HttpResponseForbidden
from django.contrib.auth.decorators import login_required
from .models import Message

@login_required
def private_chat_list(request):
    # همه چت‌های خصوصی که student آن کاربر فعلی است
    conversations = Conversation.objects.filter(
        type=ConversationType.PRIVATE,
        student=request.user
    )
    return render(request, "chats/private_list.html", {"conversations": conversations})


@login_required
def private_chat_detail(request, conversation_id):
    convo = get_object_or_404(
        Conversation, id=conversation_id, type=ConversationType.PRIVATE, student=request.user
    )

    if request.method == "POST":
        content = (request.POST.get("content") or "").strip()
        if content:
            Message.objects.create(conversation=convo, sender_user=request.user, content=content)
        return redirect("chats:private_detail", conversation_id=convo.id)

    messages = convo.messages.select_related("sender_user", "sender_assistant").order_by("created_at")
    return render(request, "chats/private_detail.html", {"conversation": convo, "messages": messages})

@login_required
def private_messages_chunk(request, convo_id):
    # اجازه دسترسی
    try:
        convo = Conversation.objects.get(id=convo_id, type=ConversationType.PRIVATE)
    except Conversation.DoesNotExist:
        return HttpResponseForbidden("No access")

    if request.user.id != convo.student_id:
        return HttpResponseForbidden("No access")

    before_id = request.GET.get("before_id")
    qs = Message.objects.filter(conversation_id=convo_id).order_by("-id")
    if before_id and str(before_id).isdigit():
        qs = qs.filter(id__lt=int(before_id))

    items = list(qs[:20].values(
        "id", "sender_user_id", "sender_assistant_id", "content", "created_at"
    ))
    items.reverse()
    return JsonResponse({"results": items})