from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APITestCase, APIClient
from rest_framework import status
from decimal import Decimal

from .models import Product, Order, OrderItem, DiscountCode


class ProductModelTest(TestCase):
    """Test Product model"""
    
    def setUp(self):
        self.product = Product.objects.create(
            id=1,
            title="Test Product",
            price=Decimal('99.99'),
            description="Test description",
            category="electronics",
            image="https://example.com/image.jpg",
            stock_quantity=10
        )
    
    def test_product_creation(self):
        """Test product is created correctly"""
        self.assertEqual(self.product.title, "Test Product")
        self.assertEqual(self.product.price, Decimal('99.99'))
        self.assertEqual(self.product.stock_quantity, 10)
    
    def test_is_in_stock(self):
        """Test stock availability check"""
        self.assertTrue(self.product.is_in_stock(5))
        self.assertTrue(self.product.is_in_stock(10))
        self.assertFalse(self.product.is_in_stock(11))
    
    def test_reduce_stock(self):
        """Test stock reduction"""
        initial_stock = self.product.stock_quantity
        result = self.product.reduce_stock(3)
        
        self.assertTrue(result)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, initial_stock - 3)


class OrderModelTest(TestCase):
    """Test Order model"""
    
    def setUp(self):
        self.order = Order.objects.create(
            order_number=1,
            total_amount=Decimal('199.98'),
            discount_amount=Decimal('0.00'),
            final_amount=Decimal('199.98')
        )
    
    def test_order_creation(self):
        """Test order is created correctly"""
        self.assertEqual(self.order.order_number, 1)
        self.assertEqual(self.order.total_amount, Decimal('199.98'))
    
    def test_apply_discount(self):
        """Test discount application"""
        self.order.apply_discount(10)  # 10% discount
        self.order.refresh_from_db()
        
        self.assertEqual(self.order.discount_amount, Decimal('19.998').quantize(Decimal('0.01')))
        self.assertEqual(self.order.final_amount, Decimal('179.982').quantize(Decimal('0.01')))


class DiscountCodeModelTest(TestCase):
    """Test DiscountCode model"""
    
    def setUp(self):
        self.order = Order.objects.create(
            order_number=1,
            total_amount=Decimal('100.00'),
            final_amount=Decimal('100.00')
        )
        self.discount_code = DiscountCode.objects.create(
            code="TEST10",
            discount_percentage=10,
            generated_for_order=5
        )
    
    def test_discount_code_creation(self):
        """Test discount code is created correctly"""
        self.assertEqual(self.discount_code.code, "TEST10")
        self.assertFalse(self.discount_code.is_used)
    
    def test_mark_as_used(self):
        """Test marking discount code as used"""
        self.discount_code.mark_as_used(self.order)
        self.discount_code.refresh_from_db()
        
        self.assertTrue(self.discount_code.is_used)
        self.assertEqual(self.discount_code.used_by_order, self.order)
        self.assertIsNotNone(self.discount_code.used_at)


class ProductAPITest(APITestCase):
    """Test Product API endpoints"""
    
    def setUp(self):
        self.client = APIClient()
        self.product1 = Product.objects.create(
            id=1,
            title="Product 1",
            price=Decimal('50.00'),
            description="Description 1",
            category="electronics",
            image="https://example.com/1.jpg",
            stock_quantity=10
        )
        self.product2 = Product.objects.create(
            id=2,
            title="Product 2",
            price=Decimal('75.00'),
            description="Description 2",
            category="clothing",
            image="https://example.com/2.jpg",
            stock_quantity=5
        )
    
    def test_list_products(self):
        """Test listing all products"""
        response = self.client.get('/api/products/')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['success'], True)
        self.assertEqual(response.data['count'], 2)
        self.assertEqual(len(response.data['products']), 2)
    
    def test_get_product_detail(self):
        """Test getting single product"""
        response = self.client.get(f'/api/products/{self.product1.id}/')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['success'], True)
        self.assertEqual(response.data['product']['id'], self.product1.id)


class CheckoutAPITest(APITestCase):
    """Test Checkout API"""
    
    def setUp(self):
        self.client = APIClient()
        self.product = Product.objects.create(
            id=1,
            title="Test Product",
            price=Decimal('100.00'),
            description="Test",
            category="electronics",
            image="https://example.com/test.jpg",
            stock_quantity=10
        )
    
    def test_checkout_without_discount(self):
        """Test checkout without discount code"""
        data = {
            'items': [
                {'product_id': 1, 'quantity': 2}
            ]
        }
        
        response = self.client.post('/api/checkout/', data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['success'], True)
        self.assertEqual(response.data['order']['order_number'], 1)
        self.assertEqual(Decimal(response.data['order']['total_amount']), Decimal('200.00'))
        
        # Check stock was reduced
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 8)
    
    def test_checkout_with_invalid_product(self):
        """Test checkout with non-existent product"""
        data = {
            'items': [
                {'product_id': 999, 'quantity': 1}
            ]
        }
        
        response = self.client.post('/api/checkout/', data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response.data['success'], False)
    
    def test_checkout_insufficient_stock(self):
        """Test checkout with insufficient stock"""
        data = {
            'items': [
                {'product_id': 1, 'quantity': 20}
            ]
        }
        
        response = self.client.post('/api/checkout/', data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('Insufficient stock', response.data['message'])
    
    def test_nth_order_discount_generation(self):
        """Test discount code generation on 5th order"""
        # Place 5 orders
        for i in range(5):
            data = {
                'items': [{'product_id': 1, 'quantity': 1}]
            }
            response = self.client.post('/api/checkout/', data, format='json')
        
        # 5th order should generate discount code
        self.assertEqual(response.data['order']['order_number'], 5)
        self.assertIsNotNone(response.data['generated_discount_code'])
        self.assertEqual(response.data['generated_discount_code'], 'SAVE10-5')
        
        # Verify discount code exists
        discount_code = DiscountCode.objects.get(code='SAVE10-5')
        self.assertEqual(discount_code.discount_percentage, 10)
        self.assertFalse(discount_code.is_used)
    
    def test_checkout_with_valid_discount_code(self):
        """Test checkout with valid discount code"""
        # Create a discount code
        discount_code = DiscountCode.objects.create(
            code="TEST10",
            discount_percentage=10,
            generated_for_order=5
        )
        
        data = {
            'items': [{'product_id': 1, 'quantity': 2}],
            'discount_code': 'TEST10'
        }
        
        response = self.client.post('/api/checkout/', data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(response.data['order']['total_amount']), Decimal('200.00'))
        self.assertEqual(Decimal(response.data['order']['discount_amount']), Decimal('20.00'))
        self.assertEqual(Decimal(response.data['order']['final_amount']), Decimal('180.00'))
        
        # Verify discount code is marked as used
        discount_code.refresh_from_db()
        self.assertTrue(discount_code.is_used)
    
    def test_checkout_with_used_discount_code(self):
        """Test checkout with already used discount code"""
        # Create a used discount code
        order = Order.objects.create(
            order_number=1,
            total_amount=Decimal('100.00'),
            final_amount=Decimal('90.00')
        )
        discount_code = DiscountCode.objects.create(
            code="USED10",
            discount_percentage=10,
            generated_for_order=5,
            is_used=True,
            used_by_order=order
        )
        
        data = {
            'items': [{'product_id': 1, 'quantity': 1}],
            'discount_code': 'USED10'
        }
        
        response = self.client.post('/api/checkout/', data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('already been used', response.data['message'])


class AdminAPITest(APITestCase):
    """Test Admin API endpoints"""
    
    def setUp(self):
        self.client = APIClient()
        
        # Create products
        self.product = Product.objects.create(
            id=1,
            title="Test Product",
            price=Decimal('100.00'),
            description="Test",
            category="electronics",
            image="https://example.com/test.jpg",
            stock_quantity=10
        )
        
        # Create orders
        self.order1 = Order.objects.create(
            order_number=1,
            total_amount=Decimal('200.00'),
            discount_amount=Decimal('0.00'),
            final_amount=Decimal('200.00')
        )
        OrderItem.objects.create(
            order=self.order1,
            product=self.product,
            product_title=self.product.title,
            quantity=2,
            price_at_purchase=self.product.price
        )
    
    def test_admin_statistics(self):
        """Test admin statistics endpoint"""
        response = self.client.get('/api/admin/statistics/')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['success'], True)
        
        stats = response.data['statistics']
        self.assertEqual(stats['total_items_purchased'], 2)
        self.assertEqual(Decimal(stats['total_purchase_amount']), Decimal('200.00'))
        self.assertEqual(stats['total_orders'], 1)
    
    def test_admin_generate_discount_code(self):
        """Test manual discount code generation"""
        data = {
            'discount_percentage': 15,
            'order_number': 10
        }
        
        response = self.client.post('/api/admin/discount-codes/generate/', data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['success'], True)
        
        # Verify code was created
        code = response.data['discount_code']['code']
        self.assertTrue(code.startswith('ADMIN15-'))


class HealthCheckTest(APITestCase):
    """Test health check endpoint"""
    
    def test_health_check(self):
        """Test health check returns success"""
        response = self.client.get('/api/health/')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['success'], True)
        self.assertIn('message', response.data)
