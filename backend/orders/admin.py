from django.contrib import admin
from .models import Cart, CartItem, Order, OrderItem


class CartItemInline(admin.TabularInline):
    model = CartItem
    extra = 0


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ["variant", "quantity", "price"]


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "session_id", "created_at"]
    inlines = [CartItemInline]


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "status", "total_amount", "created_at"]
    list_filter = ["status"]
    search_fields = ["email", "user__email"]
    inlines = [OrderItemInline]
    actions = ["mark_as_paid", "mark_as_shipped", "mark_as_delivered"]

    def mark_as_paid(self, request, queryset):
        queryset.update(status="paid")
    mark_as_paid.short_description = "Mark selected as Paid"

    def mark_as_shipped(self, request, queryset):
        queryset.update(status="shipped")
    mark_as_shipped.short_description = "Mark selected as Shipped"

    def mark_as_delivered(self, request, queryset):
        queryset.update(status="delivered")
    mark_as_delivered.short_description = "Mark selected as Delivered"
