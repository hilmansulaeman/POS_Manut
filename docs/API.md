# POS System Manut - API Documentation

Dokumentasi lengkap untuk semua API endpoints yang tersedia.

## Base URL
```
Development: http://localhost:3000/api
Production: https://your-domain.com/api
```

## Authentication

Semua API (kecuali auth endpoints) memerlukan JWT token yang disimpan dalam HTTP-only cookie.

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "email": "user@example.com",
    "name": "John Doe",
    "role": "CASHIER",
    "store": {
      "id": 1,
      "name": "Store Main"
    }
  }
}
```

### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "newuser@example.com",
  "password": "password123",
  "name": "Jane Doe",
  "role": "STAFF",
  "storeId": 1
}
```

### Logout
```http
POST /api/auth/logout
```

### Get Current Session
```http
GET /api/auth/session
```

---

## Products

### List Products
```http
GET /api/products?page=1&limit=10&search=keyword&categoryId=1&isActive=true
```

**Query Parameters:**
- `page` (optional): Page number, default 1
- `limit` (optional): Items per page, default 10, max 100
- `search` (optional): Search in name, SKU, description
- `categoryId` (optional): Filter by category
- `isActive` (optional): Filter active/inactive products

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "sku": "PRD001",
      "name": "Product Name",
      "description": "Product description",
      "price": 10000,
      "category": {
        "id": 1,
        "name": "Category Name",
        "slug": "category-slug"
      },
      "inventory": [
        {
          "quantity": 100,
          "storeId": 1,
          "store": {
            "name": "Store Main"
          }
        }
      ],
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5
  }
}
```

### Get Single Product
```http
GET /api/products/:id
```

### Create Product (Admin Only)
```http
POST /api/products
Content-Type: application/json

{
  "sku": "PRD001",
  "name": "Product Name",
  "description": "Product description",
  "price": 10000,
  "categoryId": 1,
  "imageUrl": "https://example.com/image.jpg",
  "isActive": true
}
```

### Update Product (Admin Only)
```http
PUT /api/products/:id
Content-Type: application/json

{
  "name": "Updated Name",
  "price": 12000
}
```

### Delete Product (Admin Only)
```http
DELETE /api/products/:id
```

Note: This performs a soft delete by setting `isActive=false`

---

## Categories

### List Categories
```http
GET /api/categories
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Electronics",
      "slug": "electronics",
      "_count": {
        "products": 25
      }
    }
  ]
}
```

---

## Transactions

### List Transactions
```http
GET /api/transactions?page=1&limit=10&startDate=2024-01-01&endDate=2024-12-31&status=COMPLETED&cashierId=1
```

**Query Parameters:**
- `page`, `limit`: Pagination
- `startDate`, `endDate`: Date range filter
- `status`: PENDING, COMPLETED, CANCELLED, REFUNDED
- `cashierId`: Filter by cashier

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "transactionNo": "TRX24120100001",
      "customer": {
        "id": 1,
        "name": "Customer Name",
        "phone": "08123456789"
      },
      "cashier": {
        "id": 1,
        "name": "Cashier Name"
      },
      "store": {
        "id": 1,
        "name": "Store Main"
      },
      "items": [
        {
          "id": 1,
          "product": {
            "id": 1,
            "name": "Product Name",
            "sku": "PRD001"
          },
          "quantity": 2,
          "price": 10000,
          "subtotal": 20000
        }
      ],
      "subtotal": 20000,
      "discount": 0,
      "tax": 2000,
      "total": 22000,
      "status": "COMPLETED",
      "payment": {
        "method": "CASH",
        "amount": 22000,
        "status": "PAID"
      },
      "createdAt": "2024-12-01T10:00:00.000Z"
    }
  ],
  "pagination": {...}
}
```

### Create Transaction (Cashier)
```http
POST /api/transactions
Content-Type: application/json

{
  "customerId": 1,
  "items": [
    {
      "productId": 1,
      "quantity": 2,
      "price": 10000
    }
  ],
  "discount": 1000,
  "tax": 2000,
  "paymentMethod": "CASH"
}
```

Note: This automatically:
- Generates transaction number
- Calculates totals
- Updates inventory
- Creates payment record

---

## Inventory

### List Inventory
```http
GET /api/inventory?page=1&limit=10&storeId=1&lowStock=true
```

**Query Parameters:**
- `storeId`: Filter by store (super admin only)
- `lowStock`: Show only low stock items

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "product": {
        "id": 1,
        "sku": "PRD001",
        "name": "Product Name",
        "price": 10000,
        "category": {
          "name": "Category"
        }
      },
      "store": {
        "id": 1,
        "name": "Store Main"
      },
      "quantity": 50,
      "minStock": 10,
      "updatedAt": "2024-12-01T10:00:00.000Z"
    }
  ],
  "pagination": {...}
}
```

### Update Inventory (Admin Only)
```http
PUT /api/inventory
Content-Type: application/json

{
  "productId": 1,
  "storeId": 1,
  "quantity": 100,
  "minStock": 20
}
```

---

## Customers

### List Customers
```http
GET /api/customers?page=1&limit=10&search=keyword
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "phone": "08123456789",
      "email": "customer@example.com",
      "name": "Customer Name",
      "loyaltyPoints": {
        "points": 1500
      },
      "_count": {
        "transactions": 10
      },
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {...}
}
```

### Create Customer
```http
POST /api/customers
Content-Type: application/json

{
  "phone": "08123456789",
  "email": "customer@example.com",
  "name": "Customer Name"
}
```

Note: Automatically creates loyalty points account with 0 points

---

## Error Responses

All endpoints return consistent error format:

```json
{
  "success": false,
  "error": "Error message here"
}
```

### Common HTTP Status Codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request (validation error)
- `401`: Unauthorized (not logged in)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `500`: Internal Server Error

---

## Role-Based Access Control

| Endpoint | SUPER_ADMIN | ADMIN | MANAGER | CASHIER | STAFF |
|----------|-------------|-------|---------|---------|-------|
| GET Products | ✅ | ✅ | ✅ | ✅ | ✅ |
| POST Products | ✅ | ✅ | ✅ | ❌ | ❌ |
| PUT Products | ✅ | ✅ | ✅ | ❌ | ❌ |
| DELETE Products | ✅ | ✅ | ❌ | ❌ | ❌ |
| GET Transactions | ✅ | ✅ | ✅ | ✅ | ✅ |
| POST Transactions | ✅ | ✅ | ✅ | ✅ | ❌ |
| GET Inventory | ✅ | ✅ | ✅ | ✅ | ✅ |
| PUT Inventory | ✅ | ✅ | ✅ | ❌ | ❌ |
| Customers | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## Rate Limiting

*To be implemented in production*

Recommended limits:
- 100 requests per minute for authenticated users
- 20 requests per minute for unauthenticated endpoints

---

## Testing with cURL

### Example: Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}' \
  -c cookies.txt
```

### Example: Get Products (with auth)
```bash
curl http://localhost:3000/api/products?page=1&limit=10 \
  -b cookies.txt
```

### Example: Create Transaction
```bash
curl -X POST http://localhost:3000/api/transactions \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "customerId": 1,
    "items": [{"productId": 1, "quantity": 2, "price": 10000}],
    "paymentMethod": "CASH"
  }'
```
