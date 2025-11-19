# Uniblox E-commerce Backend

A Django REST API backend for an e-commerce store with discount code generation on nth order.

## Features

- 🛍️ **Product Management**: Products fetched from Fake Store API
- 🛒 **Cart & Checkout**: Checkout functionality with stock validation
- 🎟️ **Discount Codes**: Automatic generation of discount codes for every nth order
- 📊 **Admin Statistics**: Track orders, purchases, and discount usage
- 🔐 **JWT Authentication**: Secure authentication with JWT tokens
- 🔄 **CORS Enabled**: Ready for React frontend integration

## Tech Stack

- **Framework**: Django 5.2.8
- **API**: Django REST Framework 3.16.1
- **Authentication**: JWT (djangorestframework-simplejwt)
- **Database**: SQLite3
- **External API**: Fake Store API

## Project Structure

```
backend/
├── uniblox_backend/
│   ├── project/                  # Main app
│   │   ├── models.py            # Database models
│   │   ├── serializers.py       # DRF serializers
│   │   ├── views.py             # API views
│   │   ├── urls.py              # App URLs
│   │   ├── admin.py             # Django admin config
│   │   └── management/
│   │       └── commands/
│   │           └── seed_products.py  # Seed products command
│   ├── uniblox_backend/         # Project settings
│   │   ├── settings.py          # Django settings
│   │   └── urls.py              # Main URLs
│   ├── db.sqlite3               # SQLite database
│   └── manage.py                # Django management script
├── venv/                        # Virtual environment
└── requirements.txt             # Python dependencies
```

## Installation & Setup

### 1. Prerequisites

- Python 3.8+
- pip
- Virtual environment (optional but recommended)

### 2. Clone Repository

```bash
cd /Users/tusharanumula/Desktop/uniblox_assignment/backend
```

### 3. Create Virtual Environment

```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 4. Install Dependencies

```bash
pip install -r requirements.txt
```

### 5. Run Migrations

```bash
cd uniblox_backend
python manage.py makemigrations
python manage.py migrate
```

### 6. Seed Products from Fake Store API

```bash
python manage.py seed_products
```

This command will:
- Fetch 20 products from `https://fakestoreapi.com/products`
- Store them in the database with stock quantity of 20 each

### 7. Create Superuser (Optional)

To access Django admin panel:

```bash
python manage.py createsuperuser
```

### 8. Run Development Server

```bash
python manage.py runserver
```

Server will start at: `http://127.0.0.1:8000`

## API Endpoints

### Base URL: `http://127.0.0.1:8000/api/`

### 🔐 Authentication

#### Register User
```http
POST /api/auth/register/
Content-Type: application/json

{
  "username": "testuser",
  "email": "test@example.com",
  "password": "password123",
  "password_confirm": "password123"
}
```

#### Login User
```http
POST /api/auth/login/
Content-Type: application/json

{
  "username": "testuser",
  "password": "password123"
}
```

Response includes JWT access and refresh tokens.

#### Get Current User
```http
GET /api/auth/me/
Authorization: Bearer <access_token>
```

### 🛍️ Products

#### List All Products
```http
GET /api/products/
```

Optional query parameters:
- `category`: Filter by category (e.g., `electronics`, `jewelery`, `men's clothing`, `women's clothing`)

Response:
```json
{
  "success": true,
  "count": 20,
  "products": [
    {
      "id": 1,
      "title": "Product Name",
      "price": "109.95",
      "description": "Product description",
      "category": "electronics",
      "image": "https://...",
      "stock_quantity": 20
    }
  ]
}
```

#### Get Product Detail
```http
GET /api/products/{id}/
```

### 🛒 Checkout

#### Process Checkout
```http
POST /api/checkout/
Content-Type: application/json

{
  "items": [
    {
      "product_id": 1,
      "quantity": 2
    },
    {
      "product_id": 3,
      "quantity": 1
    }
  ],
  "discount_code": "SAVE10-5"  // Optional
}
```

Response:
```json
{
  "success": true,
  "message": "Order placed successfully",
  "order": {
    "id": 1,
    "order_number": 1,
    "total_amount": "299.98",
    "discount_code": "SAVE10-5",
    "discount_amount": "29.99",
    "final_amount": "269.99",
    "created_at": "2025-11-19T...",
    "items": [...]
  },
  "generated_discount_code": "SAVE10-10"  // If this is the 5th order
}
```

**Features:**
- Validates product existence and stock availability
- Validates discount code (if provided)
- Reduces inventory after successful order
- Generates discount code if order number is divisible by 5 (nth order)
- Marks used discount codes

### 👨‍💼 Admin Endpoints

#### Generate Discount Code (Manual)
```http
POST /api/admin/discount-codes/generate/
Content-Type: application/json

{
  "discount_percentage": 10,  // Optional, defaults to 10
  "order_number": 5          // Optional, for reference
}
```

#### Get Statistics
```http
GET /api/admin/statistics/
```

Response:
```json
{
  "success": true,
  "statistics": {
    "total_items_purchased": 150,
    "total_purchase_amount": "15000.00",
    "total_discount_amount": "1200.00",
    "total_orders": 12,
    "discount_codes": [
      {
        "id": 1,
        "code": "SAVE10-5",
        "discount_percentage": 10,
        "generated_for_order": 5,
        "is_used": true,
        "used_by_order": 6,
        "created_at": "2025-11-19T...",
        "used_at": "2025-11-19T..."
      }
    ]
  }
}
```

#### List All Orders
```http
GET /api/admin/orders/
```

### 🏥 Health Check

```http
GET /api/health/
```

## Configuration

### Discount Settings

Edit `uniblox_backend/uniblox_backend/settings.py`:

```python
# Every 5th order gets a discount code
DISCOUNT_NTH_ORDER = 5

# 10% discount
DISCOUNT_PERCENTAGE = 10
```

### CORS Settings

React frontend allowed origins (default: `localhost:3000`):

```python
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
```

## Database Models

### Product
- `id`: Primary key (from Fake Store API)
- `title`: Product name
- `price`: Product price
- `description`: Product description
- `category`: Product category
- `image`: Product image URL
- `stock_quantity`: Available stock (default: 20)

### Order
- `order_number`: Sequential order number (for nth order logic)
- `user`: Foreign key to User (optional)
- `total_amount`: Total before discount
- `discount_code`: Applied discount code
- `discount_amount`: Discount amount
- `final_amount`: Final amount after discount

### OrderItem
- `order`: Foreign key to Order
- `product`: Foreign key to Product
- `product_title`: Product title (snapshot)
- `quantity`: Quantity ordered
- `price_at_purchase`: Price at time of purchase
- `subtotal`: Calculated subtotal

### DiscountCode
- `code`: Unique discount code
- `discount_percentage`: Discount percentage (e.g., 10)
- `generated_for_order`: Order number that triggered generation
- `is_used`: Whether code has been used
- `used_by_order`: Order that used this code

## Business Logic

### Nth Order Discount Generation

Every **5th order** (configurable) automatically generates a discount code:

1. Order 1-4: No discount code generated
2. Order 5: Generates `SAVE10-5` (10% discount)
3. Order 6-9: No discount code generated
4. Order 10: Generates `SAVE10-10` (10% discount)
5. And so on...

### Discount Code Validation

- Code must exist in database
- Code must not be already used
- Once used, code is marked and cannot be reused

### Stock Management

- Stock is validated before checkout
- Stock is reduced after successful order placement
- Products with 0 stock are not shown in product list

## Testing the API

### Using cURL

```bash
# List products
curl http://127.0.0.1:8000/api/products/

# Checkout
curl -X POST http://127.0.0.1:8000/api/checkout/ \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {"product_id": 1, "quantity": 2},
      {"product_id": 3, "quantity": 1}
    ]
  }'

# Admin statistics
curl http://127.0.0.1:8000/api/admin/statistics/
```

### Using Postman

1. Import the API endpoints
2. Set base URL: `http://127.0.0.1:8000/api`
3. For authenticated endpoints, add Authorization header:
   ```
   Authorization: Bearer <your_access_token>
   ```

## Django Admin Panel

Access at: `http://127.0.0.1:8000/admin/`

Features:
- View all products, orders, order items, and discount codes
- Filter and search functionality
- Manual CRUD operations

## Development Notes

### Running Tests

```bash
python manage.py test
```

### Resetting Database

```bash
rm db.sqlite3
python manage.py migrate
python manage.py seed_products
```

### Reseeding Products

```bash
python manage.py seed_products
```

This command is idempotent - it will update existing products or create new ones.

## Troubleshooting

### Port Already in Use

```bash
# Kill process on port 8000
lsof -ti:8000 | xargs kill -9
```

### CORS Errors

Ensure your React app URL is in `CORS_ALLOWED_ORIGINS` in `settings.py`.

### Migration Errors

```bash
# Reset migrations
python manage.py migrate --fake project zero
rm project/migrations/0001_initial.py
python manage.py makemigrations
python manage.py migrate
```

## Frontend Integration

The React frontend should:

1. **Store cart in state/localStorage** (no backend cart API needed)
2. **Call `/api/products/`** to display products
3. **Call `/api/checkout/`** with cart items when user clicks checkout
4. **Handle discount codes** in the checkout form
5. **Display generated discount code** if returned in checkout response

Example React checkout:

```javascript
const checkout = async (cartItems, discountCode) => {
  const response = await fetch('http://127.0.0.1:8000/api/checkout/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: cartItems.map(item => ({
        product_id: item.id,
        quantity: item.quantity
      })),
      discount_code: discountCode || ''
    })
  });
  
  const data = await response.json();
  
  if (data.success) {
    // Show success message
    if (data.generated_discount_code) {
      // Show new discount code to user
      alert(`New discount code: ${data.generated_discount_code}`);
    }
  }
};
```

## License

This project is for assignment purposes.

## Contact

Tushar Anumula

