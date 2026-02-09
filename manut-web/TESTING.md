# 🧪 Panduan Testing Backend POS Manut

Panduan lengkap untuk testing semua endpoint API sebelum digunakan oleh frontend.

---

## 📋 Table of Contents
1. [Cara Akses API Documentation](#1-cara-akses-api-documentation)
2. [Tools untuk Testing](#2-tools-untuk-testing)
3. [Setup Database](#3-setup-database)
4. [Testing dengan REST Client](#4-testing-dengan-rest-client)
5. [Testing Manual](#5-testing-manual)
6. [Test Scenarios](#6-test-scenarios)
7. [Troubleshooting](#7-troubleshooting)

---

## 1. 🎯 Cara Akses API Documentation

Backend sudah dilengkapi dengan **Swagger UI** untuk dokumentasi interaktif!

### Akses Swagger:
1. Pastikan backend running: `npm run dev`
2. Buka browser: **http://localhost:3000/api-docs**
3. Anda akan melihat dokumentasi lengkap dengan 45+ endpoints

### Keuntungan Swagger UI:
- ✅ Lihat semua endpoint yang tersedia
- ✅ Test API langsung dari browser
- ✅ Lihat request/response format
- ✅ Tidak perlu install tool tambahan

---

## 2. 🛠️ Tools untuk Testing

### Option A: **Swagger UI** (Recommended - Paling Mudah)
- URL: http://localhost:3000/api-docs
- Built-in, tidak perlu install
- Test API langsung di browser

### Option B: **VS Code REST Client Extension**
- Install extension: "REST Client" by Huachao Mao
- Buka file `api-tests.http` yang sudah dibuat
- Klik "Send Request" di atas setiap endpoint

### Option C: **Postman/Thunder Client**
- Import collection manually
- Atau copy-paste dari `api-tests.http`

### Option D: **cURL (Command Line)**
- Test langsung dari terminal
- Contoh sudah disediakan di bawah

### Option E: **Prisma Studio** (Untuk Database)
- URL: http://localhost:5555
- Untuk melihat dan edit data database
- Sudah running: `npx prisma studio`

---

## 3. 🗄️ Setup Database

### Cek Status Database
Gunakan Prisma Studio yang sudah running untuk:
1. Lihat data yang ada
2. Tambah data dummy untuk testing
3. Verify hasil testing

### Data Minimal yang Dibutuhkan:

#### 1. **User/Staff** (untuk login)
Sudah ada demo credentials:
- Email: `admin@manut.com` | Password: `admin123`
- Email: `kasir@manut.com` | Password: `kasir123`

#### 2. **Store** (minimal 1 toko)
```sql
INSERT INTO "Store" (name, address, phone, "isActive")
VALUES ('Toko Pusat', 'Jakarta', '021-123456', true);
```

#### 3. **Category** (untuk produk)
```sql
INSERT INTO "Category" (name, slug)
VALUES ('Minuman', 'minuman'), ('Makanan', 'makanan');
```

#### 4. **Product** (minimal beberapa produk)
```sql
INSERT INTO "Product" (sku, name, price, "categoryId", "isActive")
VALUES 
  ('PRD-001', 'Kopi Susu', 25000, 1, true),
  ('PRD-002', 'Teh Manis', 15000, 1, true);
```

#### 5. **Inventory** (stok produk)
```sql
INSERT INTO "Inventory" ("productId", "storeId", quantity, "minStock")
VALUES 
  (1, 1, 100, 10),
  (2, 1, 50, 10);
```

---

## 4. 🧪 Testing dengan REST Client

### Step-by-Step Testing:

#### 1️⃣ **Test Authentication**
```http
### Login Admin
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "admin@manut.com",
  "password": "admin123"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Login berhasil",
  "user": {
    "id": 1,
    "email": "admin@manut.com",
    "name": "Admin",
    "role": "SUPER_ADMIN"
  }
}
```

#### 2️⃣ **Test Products (Public - No Auth)**
```http
### Get All Products
GET http://localhost:3000/api/products
```

#### 3️⃣ **Test Customer Registration**
```http
### Register Customer
POST http://localhost:3000/api/auth/register-customer
Content-Type: application/json

{
  "phone": "081234567890",
  "name": "Customer Test",
  "email": "customer@test.com",
  "password": "customer123"
}
```

#### 4️⃣ **Test Customer Login (Passwordless)**
```http
### Login Customer
POST http://localhost:3000/api/auth/login-customer
Content-Type: application/json

{
  "phone": "081234567890"
}
```

---

## 5. 🔧 Testing Manual (cURL)

### Authentication
```bash
# Staff Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@manut.com","password":"admin123"}'

# Customer Login
curl -X POST http://localhost:3000/api/auth/login-customer \
  -H "Content-Type: application/json" \
  -d '{"phone":"081234567890"}'
```

### Products
```bash
# Get All Products
curl http://localhost:3000/api/products

# Get Product by ID
curl http://localhost:3000/api/products/1

# Search Products
curl "http://localhost:3000/api/products?search=kopi"
```

### Categories
```bash
# Get All Categories
curl http://localhost:3000/api/categories

# Get Category with Products
curl http://localhost:3000/api/categories/1
```

### Payment Methods
```bash
# Get Available Payment Methods
curl http://localhost:3000/api/payment-methods
```

---

## 6. 🎬 Test Scenarios

### 📌 SCENARIO 1: Complete POS Flow (Cashier Journey)

**Goal:** Test satu flow lengkap dari kasir mulai shift sampai selesai

```http
### 1. Login sebagai Kasir
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "kasir@manut.com",
  "password": "kasir123"
}

### 2. Cek Status Shift
GET http://localhost:3000/api/shifts/status

### 3. Buka Shift (jika belum)
POST http://localhost:3000/api/shifts/open
Content-Type: application/json

{
  "initialCash": 500000,
  "notes": "Shift pagi"
}

### 4. Buat Transaksi
POST http://localhost:3000/api/transactions
Content-Type: application/json

{
  "customerId": 1,
  "storeId": 1,
  "items": [
    {
      "productId": 1,
      "quantity": 2,
      "price": 25000
    }
  ],
  "discount": 0,
  "tax": 5000
}

### 5. Proses Pembayaran
POST http://localhost:3000/api/transactions/1/pay
Content-Type: application/json

{
  "method": "CASH",
  "amount": 55000
}

### 6. Lihat Receipt
GET http://localhost:3000/api/transactions/1

### 7. Lihat Summary Shift
GET http://localhost:3000/api/shifts/summary

### 8. Tutup Shift
POST http://localhost:3000/api/shifts/close
Content-Type: application/json

{
  "finalCash": 550000,
  "notes": "Shift selesai"
}
```

### 📌 SCENARIO 2: Customer Journey (Mobile App)

**Goal:** Test flow lengkap customer dari registrasi sampai pembelian

```http
### 1. Register Customer
POST http://localhost:3000/api/auth/register-customer
Content-Type: application/json

{
  "phone": "081234567890",
  "name": "John Doe",
  "email": "john@example.com",
  "password": "customer123"
}

### 2. Login Customer (Passwordless)
POST http://localhost:3000/api/auth/login-customer
Content-Type: application/json

{
  "phone": "081234567890"
}

### 3. Browse Products
GET http://localhost:3000/api/products

### 4. Lihat Loyalty Points
GET http://localhost:3000/api/customers/1/points

### 5. Lihat Purchase History
GET http://localhost:3000/api/customers/1/history
```

### 📌 SCENARIO 3: Inventory Management

**Goal:** Test manajemen stok dari awal sampai alert low stock

```http
### 1. Lihat Semua Inventory
GET http://localhost:3000/api/inventory

### 2. Tambah Stok (Pembelian)
PATCH http://localhost:3000/api/inventory/adjustment
Content-Type: application/json

{
  "productId": 1,
  "storeId": 1,
  "quantity": 50,
  "type": "PURCHASE",
  "notes": "Restok bulanan"
}

### 3. Kurangi Stok (Barang Rusak)
PATCH http://localhost:3000/api/inventory/adjustment
Content-Type: application/json

{
  "productId": 1,
  "storeId": 1,
  "quantity": -5,
  "type": "DAMAGE",
  "notes": "Produk kadaluarsa"
}

### 4. Cek Low Stock Alerts
GET http://localhost:3000/api/inventory/low-stock

### 5. Lihat Audit Logs
GET http://localhost:3000/api/inventory/logs
```

### 📌 SCENARIO 4: Reports & Analytics

```http
### 1. Sales Summary Harian
GET http://localhost:3000/api/reports/sales-summary?period=daily

### 2. Top Selling Products
GET http://localhost:3000/api/reports/top-products?limit=5

### 3. Payment Distribution
GET http://localhost:3000/api/reports/payment-distribution

### 4. Profit & Loss
GET http://localhost:3000/api/reports/profit-loss
```

---

## 7. 🐛 Troubleshooting

### ❌ Error: "Database not found"
**Solution:**
```bash
# Run migration
npx prisma migrate dev

# Generate Prisma Client
npx prisma generate
```

### ❌ Error: "User not found" saat login
**Solution:** 
- Buka Prisma Studio (http://localhost:5555)
- Lihat tabel `User`
- Pastikan ada user dengan email yang digunakan
- Atau buat user baru

### ❌ Error: "Cookie not set" / Authentication issues
**Solution:**
- Test endpoint yang tidak perlu auth dulu (Products, Categories)
- Pastikan login berhasil dan cookie tersimpan
- Di REST Client, cookies otomatis tersimpan per session

### ❌ Error: "Product not found" saat create transaction
**Solution:**
- Cek tabel `Product` di Prisma Studio
- Pastikan `productId` yang digunakan ada di database
- Pastikan product `isActive = true`

### ❌ Error: "Insufficient stock"
**Solution:**
- Cek tabel `Inventory`
- Pastikan quantity cukup untuk transaksi
- Tambah stok via inventory adjustment endpoint

---

## 📝 Checklist Testing

### ✅ Authentication & Authorization
- [ ] Staff login (admin & kasir)
- [ ] Customer registration
- [ ] Customer login (passwordless)
- [ ] Session check
- [ ] Logout

### ✅ Products & Categories
- [ ] List products
- [ ] Search products
- [ ] Get product detail
- [ ] Create/Update/Delete product (with auth)
- [ ] List categories
- [ ] Get category with products

### ✅ Inventory Management
- [ ] View inventory
- [ ] Stock adjustment (add)
- [ ] Stock adjustment (reduce)
- [ ] Low stock alerts
- [ ] Inventory logs

### ✅ Customers
- [ ] List customers
- [ ] Create customer
- [ ] Update customer
- [ ] Purchase history
- [ ] Loyalty points

### ✅ Transactions (POS)
- [ ] Create transaction
- [ ] Process payment
- [ ] Get receipt
- [ ] Void transaction
- [ ] List transactions

### ✅ Shifts
- [ ] Check shift status
- [ ] Open shift
- [ ] Shift summary
- [ ] Close shift

### ✅ Reports
- [ ] Sales summary
- [ ] Top products
- [ ] Payment distribution
- [ ] Profit & loss

### ✅ Settings & Users
- [ ] Get/Update store settings
- [ ] List staff users

---

## 🎉 Tips Testing

1. **Start Simple**: Test endpoint yang tidak perlu auth dulu (Products, Categories)
2. **Use Swagger UI**: Paling mudah untuk eksplorasi awal
3. **Check Database**: Selalu verify di Prisma Studio
4. **Follow Scenarios**: Gunakan test scenarios yang sudah disediakan
5. **Monitor Console**: Lihat log di terminal tempat `npm run dev` jalan

---

## 📞 Quick Reference URLs

| Service | URL |
|---------|-----|
| Backend API | http://localhost:3000 |
| Swagger Docs | http://localhost:3000/api-docs |
| Prisma Studio | http://localhost:5555 |

---

**Happy Testing! 🚀**
