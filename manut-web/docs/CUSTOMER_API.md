# Customer Mobile API Documentation

## Base URL
```
http://localhost:3000/api/customer
```

---

## 📱 **1. MENU BROWSING**

### GET `/menu`
Browse available products/menu items.

**Parameters:**
- `search` (optional): Search by product name or description
- `categoryId` (optional): Filter by category ID
- `storeId` (optional): Filter by store ID
- `page` (default: 1): Page number
- `limit` (default: 20): Items per page

**Example Request:**
```bash
GET /api/customer/menu?search=coffee&categoryId=1&page=1&limit=10
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Americano",
      "description": "Bold espresso with hot water",
      "price": 25000,
      "imageUrl": "/uploads/coffee.jpg",
      "category": {
        "id": 1,
        "name": "Coffee",
        "slug": "coffee"
      },
      "modifierGroups": [
        {
          "id": 1,
          "name": "Sugar Level",
          "minSelect": 1,
          "maxSelect": 1,
          "options": [
            { "id": 1, "name": "Normal", "price": 0 },
            { "id": 2, "name": "Less Sugar", "price": 0 },
            { "id": 3, "name": "No Sugar", "price": 0 }
          ]
        },
        {
          "id": 2,
          "name": "Temperature",
          "minSelect": 1,
          "maxSelect": 1,
          "options": [
            { "id": 4, "name": "Hot", "price": 0 },
            { "id": 5, "name": "Ice", "price": 0 }
          ]
        }
      ],
      "inStock": true
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "totalPages": 5
  }
}
```

---

## 🏷️ **2. CATEGORIES**

### GET `/categories`
Get all product categories.

**Parameters:**
- `storeId` (optional): Filter by store

**Example Request:**
```bash
GET /api/customer/categories?storeId=1
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Coffee",
      "slug": "coffee",
      "productCount": 12
    },
    {
      "id": 2,
      "name": "Pastries",
      "slug": "pastries",
      "productCount": 8
    }
  ]
}
```

---

## 🛒 **3. ORDER PLACEMENT**

### POST `/orders`
Create a new order from mobile app.

**Request Body:**
```json
{
  "customerName": "John Doe",
  "customerPhone": "081234567890",
  "customerEmail": "john@example.com",
  "storeId": 1,
  "tableId": 5,
  "orderType": "DINE_IN",
  "notes": "Extra hot please",
  "totalAmount": 50000,
  "items": [
    {
      "productId": 1,
      "quantity": 2,
      "price": 25000,
      "modifiers": [
        { "id": 1, "name": "Normal", "price": 0 },
        { "id": 4, "name": "Hot", "price": 0 }
      ]
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "orderId": 123,
    "transactionNo": "TRX-20240127-001",
    "totalAmount": 50000,
    "status": "PENDING",
    "message": "Order placed successfully! Please proceed to payment."
  }
}
```

**Order Types:**
- `DINE_IN`: Table ordering (requires `tableId`)
- `TAKEAWAY`: Pickup order
- `DELIVERY`: Delivery order

---

### GET `/orders`
Track customer orders.

**Parameters:**
- `phone` (required): Customer phone number
- OR `orderId`: Specific order ID

**Example Request:**
```bash
GET /api/customer/orders?phone=081234567890
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 123,
      "transactionNo": "TRX-20240127-001",
      "status": "COMPLETED",
      "total": 50000,
      "createdAt": "2024-01-27T10:30:00Z",
      "table": "Table 5",
      "items": [
        {
          "productName": "Americano",
          "quantity": 2,
          "price": 25000,
          "modifiers": [...]
        }
      ],
      "payment": {
        "method": "E_WALLET",
        "status": "PAID"
      }
    }
  ]
}
```

---

## 💎 **4. LOYALTY POINTS**

### GET `/loyalty?phone={phone}`
Get customer loyalty points and history.

**Parameters:**
- `phone` (required): Customer phone number

**Example Request:**
```bash
GET /api/customer/loyalty?phone=081234567890
```

**Response:**
```json
{
  "success": true,
  "data": {
    "customer": {
      "id": 42,
      "name": "John Doe",
      "phone": "081234567890",
      "email": "john@example.com",
      "joinedAt": "2024-01-01T00:00:00Z"
    },
    "loyalty": {
      "currentPoints": 250,
      "lifetimePoints": 500,
      "pointsUsed": 250
    },
    "statistics": {
      "totalTransactions": 15,
      "totalSpent": 750000,
      "averageOrderValue": 50000
    },
    "recentActivity": [
      {
        "id": 1,
        "type": "PURCHASE",
        "points": 50,
        "transactionNo": "TRX-20240127-001",
        "date": "2024-01-27T10:30:00Z"
      }
    ],
    "recentOrders": [
      {
        "id": 123,
        "transactionNo": "TRX-20240127-001",
        "amount": 50000,
        "date": "2024-01-27T10:30:00Z"
      }
    ]
  }
}
```

---

## 🎯 **INTEGRATION GUIDE**

### 1. **Menu Display**
```javascript
// Fetch menu items
const response = await fetch('/api/customer/menu?page=1&limit=20')
const { data, pagination } = await response.json()

// Display products with modifiers
data.forEach(product => {
  console.log(`${product.name} - Rp ${product.price}`)
  
  product.modifierGroups.forEach(group => {
    console.log(`  ${group.name} (select ${group.minSelect}-${group.maxSelect}):`)
    group.options.forEach(opt => {
      console.log(`    - ${opt.name} (+${opt.price})`)
    })
  })
})
```

### 2. **QR Code Table Ordering**
```javascript
// User scans QR code with tableId=5
const orderData = {
  customerName: "John Doe",
  customerPhone: "081234567890",
  storeId: 1,
  tableId: 5,  // From QR code
  orderType: "DINE_IN",
  totalAmount: calculateTotal(cart),
  items: cart.map(item => ({
    productId: item.id,
    quantity: item.quantity,
    price: item.price,
    modifiers: item.selectedModifiers
  }))
}

const response = await fetch('/api/customer/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(orderData)
})

const { data } = await response.json()
console.log('Order placed:', data.transactionNo)
```

### 3. **Order Tracking**
```javascript
// Track by phone number
const response = await fetch('/api/customer/orders?phone=081234567890')
const { data } = await response.json()

// Show order status
data.forEach(order => {
  console.log(`${order.transactionNo}: ${order.status}`)
  console.log(`Payment: ${order.payment.status}`)
})
```

### 4. **Loyalty Check**
```javascript
// Check customer points
const response = await fetch('/api/customer/loyalty?phone=081234567890')
const { data } = await response.json()

console.log(`Points: ${data.loyalty.currentPoints}`)
console.log(`Total Spent: Rp ${data.statistics.totalSpent}`)
```

---

## 📋 **PAYMENT STATUS FLOW**

### Order Status:
- `PENDING`: Order placed, awaiting payment
- `COMPLETED`: Payment confirmed, order in kitchen
- `CANCELLED`: Order cancelled

### Payment Status:
- `PENDING`: Awaiting payment
- `PAID`: Payment confirmed
- `FAILED`: Payment failed
- `REFUNDED`: Payment refunded

---

## 🔒 **AUTHENTICATION**

Currently, the customer API uses **phone number-based identification** (no JWT required for MVP).

For production, consider adding:
- OTP verification
- JWT tokens
- Session management

---

## 🚀 **NEXT STEPS: PAYMENT GATEWAY**

To enable online payment, integrate:

**Midtrans Example:**
```javascript
// 1. Create Midtrans Snap Token (backend)
POST /api/customer/orders (returns orderId)
POST /api/payment/midtrans/create-token (returns snap_token)

// 2. Open Midtrans payment page (mobile)
window.snap.pay(snap_token)

// 3. Webhook callback (backend)
POST /api/payment/midtrans/callback (update payment status)
```

---

## 📞 **SUPPORT**

For questions or issues:
- Check server logs: `npm run dev`
- Test endpoints: Postman / cURL
- Database: Prisma Studio (`npx prisma studio`)
