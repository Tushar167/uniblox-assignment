from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Sum
from decimal import Decimal
from .utils.jwt_auth import JWTAuthentication

from .models import Product, Order, OrderItem, DiscountCode
from .serializers import ProductSerializer, UserRegistrationSerializer, UserSerializer

@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    serializer = UserRegistrationSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'success': True,
            'message': 'User registered successfully',
            'user': UserSerializer(user).data,
            'tokens': {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            }
        }, status=status.HTTP_201_CREATED)
    
    return Response({
        'success': False,
        'message': 'Registration failed',
        'errors': serializer.errors
    }, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def login_user(request):
    from django.contrib.auth import authenticate
    
    email = request.data.get('email')
    password = request.data.get('password')
    
    if not email or not password:
        return Response({
            'success': False,
            'message': 'Email and password are required'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        user_obj = User.objects.get(email=email)
        user = authenticate(username=user_obj.username, password=password)
    except User.DoesNotExist:
        user = None
    
    if user is not None:
        refresh = RefreshToken.for_user(user)
        return Response({
            'success': True,
            'message': 'Login successful',
            'user': UserSerializer(user).data,
            'tokens': {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            }
        }, status=status.HTTP_200_OK)
    
    return Response({
        'success': False,
        'message': 'Invalid email or password'
    }, status=status.HTTP_401_UNAUTHORIZED)


@api_view(['GET'])
@permission_classes([AllowAny])
def product_list(request):
    if Product.objects.count() == 0:
        try:
            import requests
            response = requests.get('https://fakestoreapi.com/products')
            response.raise_for_status()
            products_data = response.json()
            
            for product_data in products_data:
                Product.objects.create(
                    id=product_data['id'],
                    title=product_data['title'],
                    price=product_data['price'],
                    description=product_data['description'],
                    category=product_data['category'],
                    image=product_data['image'],
                    stock_quantity=20
                )
        except Exception as e:
            return Response({
                'success': False,
                'message': f'Error loading products: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    queryset = Product.objects.filter(stock_quantity__gt=0)
    
    category = request.query_params.get('category', None)
    if category:
        queryset = queryset.filter(category=category)
    
    serializer = ProductSerializer(queryset, many=True)
    return Response({
        'success': True,
        'count': queryset.count(),
        'products': serializer.data
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def product_detail(request, pk):
    try:
        product = Product.objects.get(id=pk)
    except Product.DoesNotExist:
        return Response({
            'success': False,
            'message': 'Product not found'
        }, status=status.HTTP_404_NOT_FOUND)
    
    serializer = ProductSerializer(product)
    return Response({
        'success': True,
        'product': serializer.data
    })

@api_view(['POST'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated])
@transaction.atomic
def checkout(request):
    items = request.data.get('items', [])
    discount_code = request.data.get('discount_code', '').strip()
    
    if not items:
        return Response({
            'success': False,
            'message': 'Cart is empty'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    total_amount = Decimal('0.00')
    order_items = []
    
    for item in items:
        product_id = item.get('product_id')
        quantity = item.get('quantity', 1)
        
        try:
            product = Product.objects.get(id=product_id)
            total_amount += product.price * quantity
            order_items.append({
                'product': product,
                'quantity': quantity
            })
        except Product.DoesNotExist:
            return Response({
                'success': False,
                'message': f'Product {product_id} not found'
            }, status=status.HTTP_400_BAD_REQUEST)
    
    discount_amount = Decimal('0.00')
    discount_obj = None
    
    if discount_code:
        try:
            discount_obj = DiscountCode.objects.get(code=discount_code, is_used=False)
            discount_amount = (total_amount * discount_obj.discount_percentage) / 100
        except DiscountCode.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Invalid or already used discount code'
            }, status=status.HTTP_400_BAD_REQUEST)
    
    final_amount = total_amount - discount_amount
    
    last_order = Order.objects.order_by('-order_number').first()
    order_number = (last_order.order_number + 1) if last_order else 1
    
    order = Order.objects.create(
        order_number=order_number,
        user=request.user,
        total_amount=total_amount,
        discount_code=discount_code if discount_code else None,
        discount_amount=discount_amount,
        final_amount=final_amount
    )
    
    for item in order_items:
        OrderItem.objects.create(
            order=order,
            product=item['product'],
            product_title=item['product'].title,
            quantity=item['quantity'],
            price_at_purchase=item['product'].price
        )
        item['product'].reduce_stock(item['quantity'])
    
    if discount_obj:
        discount_obj.mark_as_used(order)
    
    generated_code = None
    if order_number % 5 == 0:
        new_discount = DiscountCode.objects.create(
            code=f"SAVE10-{order_number}",
            discount_percentage=10,
            generated_for_order=order_number
        )
        generated_code = new_discount.code
    
    return Response({
        'success': True,
        'message': 'Order placed successfully',
        'order': {
            'order_number': order.order_number,
            'total_amount': float(order.total_amount),
            'discount_amount': float(order.discount_amount),
            'final_amount': float(order.final_amount),
            'discount_code': order.discount_code,
            'items': [{
                'product_title': item['product'].title,
                'quantity': item['quantity'],
                'subtotal': float(item['product'].price * item['quantity'])
            } for item in order_items]
        },
        'generated_discount_code': generated_code
    }, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated])
def admin_statistics(request):
    if not request.user.is_staff:
        return Response({
            'success': False,
            'message': 'Admin privileges required'
        }, status=status.HTTP_403_FORBIDDEN)
    
    total_items = OrderItem.objects.aggregate(total=Sum('quantity'))['total'] or 0
    
    order_stats = Order.objects.aggregate(
        total_purchase=Sum('total_amount'),
        total_discount=Sum('discount_amount')
    )
    
    discount_codes = DiscountCode.objects.all()
    codes_list = [{
        'code': dc.code,
        'discount_percentage': dc.discount_percentage,
        'is_used': dc.is_used,
        'generated_for_order': dc.generated_for_order
    } for dc in discount_codes]
    
    return Response({
        'success': True,
        'statistics': {
            'total_items_purchased': total_items,
            'total_purchase_amount': float(order_stats['total_purchase'] or 0),
            'total_discount_amount': float(order_stats['total_discount'] or 0),
            'total_orders': Order.objects.count(),
            'discount_codes': codes_list
        }
    })
