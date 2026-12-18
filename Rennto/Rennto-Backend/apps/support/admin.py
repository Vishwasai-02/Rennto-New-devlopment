"""Admin registrations for Rennto Support entities."""
from django.contrib import admin

from apps.support.models import (
    SupportAnswer,
    SupportCategory,
    SupportQuestion,
    SupportSettings,
    SupportTicket,
)


@admin.register(SupportCategory)
class SupportCategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "user_type", "title", "icon", "display_order", "is_active")
    list_filter = ("user_type", "is_active")
    search_fields = ("id", "title")
    ordering = ("user_type", "display_order")


class SupportAnswerInline(admin.StackedInline):
    model = SupportAnswer
    extra = 0


@admin.register(SupportQuestion)
class SupportQuestionAdmin(admin.ModelAdmin):
    list_display = ("id", "user_type", "category", "title", "display_order", "is_active", "is_emergency")
    list_filter = ("user_type", "category", "is_active", "is_emergency")
    search_fields = ("id", "title")
    ordering = ("user_type", "category", "display_order")
    inlines = [SupportAnswerInline]


@admin.register(SupportAnswer)
class SupportAnswerAdmin(admin.ModelAdmin):
    list_display = ("question", "is_active", "updated_at")
    list_filter = ("is_active",)
    search_fields = ("question__id", "question__title", "answer_text")


@admin.register(SupportSettings)
class SupportSettingsAdmin(admin.ModelAdmin):
    list_display = ("key", "support_phone", "is_active", "updated_at")


@admin.register(SupportTicket)
class SupportTicketAdmin(admin.ModelAdmin):
    list_display = (
        "ticket_reference",
        "user_type",
        "category_label",
        "issue_label",
        "status",
        "priority",
        "contact_phone",
        "created_at",
    )
    list_filter = ("user_type", "status", "priority", "category_id")
    search_fields = (
        "ticket_reference",
        "user_id_ref",
        "property_id",
        "booking_id",
        "transaction_reference",
        "contact_phone",
        "issue_label",
    )
    readonly_fields = ("id", "ticket_reference", "created_at", "updated_at")

