from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Product, Order, OrderItem, DiscountCode


class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ['id', 'title', 'price', 'description', 'category', 'image', 'stock_quantity']
        read_only_fields = ['id']


class OrderItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(write_only=True)
    product_title = serializers.CharField(read_only=True)
    price_at_purchase = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    
    class Meta:
        model = OrderItem
        fields = ['id', 'product_id', 'product_title', 'quantity', 'price_at_purchase', 'subtotal']
        read_only_fields = ['id', 'product_title', 'price_at_purchase', 'subtotal']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'total_amount', 'discount_code', 
            'discount_amount', 'final_amount', 'created_at', 'items'
        ]
        read_only_fields = [
            'id', 'order_number', 'total_amount', 'discount_amount', 
            'final_amount', 'created_at'
        ]


class CheckoutSerializer(serializers.Serializer):
    items = serializers.ListField(
        child=serializers.DictField(
            child=serializers.IntegerField()
        ),
        write_only=True,
        help_text="List of items: [{'product_id': 1, 'quantity': 2}, ...]"
    )
    discount_code = serializers.CharField(
        required=False, 
        allow_blank=True,
        help_text="Optional discount code"
    )


class CheckoutResponseSerializer(serializers.Serializer):
    success = serializers.BooleanField()
    message = serializers.CharField()
    order = OrderSerializer(required=False)
    generated_discount_code = serializers.CharField(required=False, allow_null=True)


class DiscountCodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = DiscountCode
        fields = [
            'id', 'code', 'discount_percentage', 'generated_for_order', 
            'is_used', 'used_by_order', 'created_at', 'used_at'
        ]
        read_only_fields = fields


class AdminStatisticsSerializer(serializers.Serializer):
    total_items_purchased = serializers.IntegerField()
    total_purchase_amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    total_discount_amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    total_orders = serializers.IntegerField()
    discount_codes = DiscountCodeSerializer(many=True)


class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    password_confirm = serializers.CharField(write_only=True, min_length=6)
    
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password_confirm', 'first_name', 'last_name']
        extra_kwargs = {
            'email': {'required': True},
            'first_name': {'required': False},
            'last_name': {'required': False}
        }
    
    def validate(self, data):
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError({"password": "Passwords do not match."})
        return data
    
    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(**validated_data)
        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'is_staff']
        read_only_fields = fields
