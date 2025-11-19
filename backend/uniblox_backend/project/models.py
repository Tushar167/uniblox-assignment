from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


class Product(models.Model):
    id = models.IntegerField(primary_key=True)
    title = models.CharField(max_length=500)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField()
    category = models.CharField(max_length=200)
    image = models.URLField(max_length=500)
    stock_quantity = models.IntegerField(default=20)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['id']
        verbose_name = 'Product'
        verbose_name_plural = 'Products'

    def __str__(self):
        return self.title

    def is_in_stock(self, quantity=1):
        return self.stock_quantity >= quantity

    def reduce_stock(self, quantity):
        if self.is_in_stock(quantity):
            self.stock_quantity -= quantity
            self.save()
            return True
        return False


class Order(models.Model):
    order_number = models.IntegerField(unique=True)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='orders')
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    discount_code = models.CharField(max_length=50, null=True, blank=True)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    final_amount = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Order'
        verbose_name_plural = 'Orders'

    def __str__(self):
        return f"Order #{self.order_number}"

    def apply_discount(self, discount_percentage):
        self.discount_amount = (self.total_amount * discount_percentage) / 100
        self.final_amount = self.total_amount - self.discount_amount
        self.save()


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True)
    product_title = models.CharField(max_length=500)
    quantity = models.IntegerField()
    price_at_purchase = models.DecimalField(max_digits=10, decimal_places=2)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        verbose_name = 'Order Item'
        verbose_name_plural = 'Order Items'

    def __str__(self):
        return f"{self.quantity}x {self.product_title} in Order #{self.order.order_number}"

    def save(self, *args, **kwargs):
        self.subtotal = self.quantity * self.price_at_purchase
        super().save(*args, **kwargs)


class DiscountCode(models.Model):
    code = models.CharField(max_length=50, unique=True)
    discount_percentage = models.IntegerField()
    generated_for_order = models.IntegerField()
    is_used = models.BooleanField(default=False)
    used_by_order = models.ForeignKey(Order, on_delete=models.SET_NULL, null=True, blank=True, related_name='discount_used')
    created_at = models.DateTimeField(default=timezone.now)
    used_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Discount Code'
        verbose_name_plural = 'Discount Codes'

    def __str__(self):
        return f"{self.code} - {'Used' if self.is_used else 'Available'}"

    def mark_as_used(self, order):
        self.is_used = True
        self.used_by_order = order
        self.used_at = timezone.now()
        self.save()
