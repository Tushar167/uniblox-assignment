from django.contrib import admin
from .models import Product, Order, OrderItem, DiscountCode


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'price', 'category', 'stock_quantity', 'created_at']
    list_filter = ['category']
    search_fields = ['title', 'description']


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['order_number', 'user', 'total_amount', 'discount_code', 'discount_amount', 'final_amount', 'created_at']
    list_filter = ['created_at']
    search_fields = ['order_number', 'discount_code']
    readonly_fields = ['order_number', 'created_at']


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    list_display = ['order', 'product_title', 'quantity', 'price_at_purchase', 'subtotal']
    list_filter = ['order']
    search_fields = ['product_title']


@admin.register(DiscountCode)
class DiscountCodeAdmin(admin.ModelAdmin):
    list_display = ['code', 'discount_percentage', 'generated_for_order', 'is_used', 'created_at', 'used_at']
    list_filter = ['is_used', 'created_at']
    search_fields = ['code']
    readonly_fields = ['created_at', 'used_at']
