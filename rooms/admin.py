from django.contrib import admin
from .models import Room, Membership

class MembershipInline(admin.TabularInline):
    model = Membership
    extra = 1

@admin.register(Room)
class RoomAdmin(admin.ModelAdmin):
    list_display = ("title", "owner", "is_public", "created_at")
    search_fields = ("title", "owner__username")
    inlines = [MembershipInline]

@admin.register(Membership)
class MembershipAdmin(admin.ModelAdmin):
    list_display = ("room", "user", "assistant", "role_in_room")
    list_filter = ("role_in_room",)
    search_fields = ("room__title", "user__username", "assistant__display_name")
