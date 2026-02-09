# 📱 MANUAL PAYMENT SYSTEM - DOCUMENTATION

## 🎯 OVERVIEW

**Manual Payment System** memungkinkan customer order via mobile app **TANPA** payment gateway integration (GRATIS, 0% fee).

Payment verification dilakukan **manual** oleh staff admin.

---

## 💰 PAYMENT FLOW

### **CUSTOMER SIDE (Mobile App):**

```
1. Browse menu → Add to cart → Checkout
2. Enter info (Name, Phone)
3. Choose payment method:
   ┌─────────────────────────────┐
   │ A. Pay at Counter          │ → No upload needed
   │ B. Bank Transfer (Manual)  │ → Upload screenshot
   │ C. E-Wallet (Manual)       │ → Upload screenshot
   └─────────────────────────────┘
4. IF transfer: Upload payment proof (screenshot)
5. Submit order → wait for admin confirmation
6. Order status: PENDING PAYMENT
```

### **ADMIN SIDE (Website):**

```
1. Open: /payment-confirmation
2. See list of pending payments
3. Click "View Proof" → See transfer screenshot
4. Verify:
   ✓ Amount matches order total
   ✓ Transfer to correct account
   ✓ Screenshot authentic
5. Click "Approve" → Order status: COMPLETED
   OR "Reject" → Order status: CANCELLED
6. Customer gets notification (future: push notification)
```

---

## 📊 PAYMENT METHODS SUPPORTED

| Method | Upload Proof | Admin Action | Best For |
|--------|--------------|--------------|----------|
| **Pay at Counter** | ❌ No | Auto-approve atau manual | Dine-in QR ordering |
| **Bank Transfer** | ✅ Yes | Verifikasi screenshot | Delivery, Pickup |
| **E-Wallet** (GoPay/OVO/Dana) | ✅ Yes | Verifikasi screenshot | All types |
| **Cash on Delivery** | ❌ No | Approve setelah delivered | Delivery only |

---

## 🔧 TECHNICAL IMPLEMENTATION

### **API Endpoints:**

#### **1. Create Order (Customer)**
```http
POST /api/customer/orders

Body:
{
  "customerName": "John Doe",
  "customerPhone": "081234567890",
  "storeId": 1,
  "orderType": "DELIVERY",
  "totalAmount": 100000,
  "items": [...]
}

Response:
{
  "success": true,
  "data": {
    "orderId": 123,
    "transactionNo": "TRX-20250127-001",
    "status": "PENDING",
    "message": "Order placed. Please upload payment proof."
  }
}
```

#### **2. Upload Payment Proof (Customer)**
```http
POST /api/customer/upload-payment

Content-Type: multipart/form-data

Body:
- file: [image file]
- orderId: 123

Response:
{
  "success": true,
  "data": {
    "proofUrl": "/uploads/payments/payment-123-1234567890.jpg",
    "message": "Payment proof uploaded. Waiting for confirmation."
  }
}
```

#### **3. Get Pending Payments (Admin)**
```http
GET /api/transactions?status=PENDING&paymentStatus=PENDING

Response:
{
  "success": true,
  "data": [
    {
      "id": 123,
      "transactionNo": "TRX-20250127-001",
      "total": 100000,
      "customer": {...},
      "payment": {
        "method": "BANK_TRANSFER",
        "status": "PENDING",
        "metadata": {
          "proofUrl": "/uploads/payments/payment-123-xxx.jpg"
        }
      }
    }
  ]
}
```

#### **4. Approve/Reject Payment (Admin)**
```http
PATCH /api/transactions/123

Body:
{
  "status": "COMPLETED",  // or "CANCELLED"
  "paymentStatus": "PAID"  // or "FAILED"
}

Response:
{
  "success": true,
  "message": "Payment approved"
}
```

---

## 📱 MOBILE APP INTEGRATION

### **Payment Selection Screen:**

```typescript
const PaymentMethodScreen = () => {
  const [paymentMethod, setPaymentMethod] = useState('PAY_AT_COUNTER')
  const [proofImage, setProofImage] = useState(null)

  const submitOrder = async () => {
    // 1. Create order
    const orderResponse = await axios.post('/api/customer/orders', {
      ...orderData,
      // payment metadata
    })

    const orderId = orderResponse.data.data.orderId

    // 2. IF payment method requires proof
    if (['BANK_TRANSFER', 'E_WALLET'].includes(paymentMethod)) {
      const formData = new FormData()
      formData.append('file', proofImage)
      formData.append('orderId', orderId)

      await axios.post('/api/customer/upload-payment', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
    }

    // 3. Navigate to order tracking
    navigation.navigate('OrderTracking', { orderId })
  }
}
```

---

## 🏦 RECOMMENDED BANK ACCOUNTS

**Untuk ditampilkan di mobile app:**

```typescript
const PAYMENT_INFO = {
  bankTransfer: {
    bankName: "BCA",
    accountNumber: "1234567890",
    accountName: "PT MANUT CAFE",
    instructions: "Transfer sesuai nominal, lalu upload bukti transfer"
  },
  eWallet: {
    gopay: "081234567890",
    ovo: "081234567890",
    dana: "081234567890",
    instructions: "Transfer ke nomor di atas, lalu screenshot bukti"
  }
}
```

**Display di app:**
```
┌──────────────────────────────┐
│  TRANSFER KE:                │
│  Bank: BCA                   │
│  No Rek: 1234567890          │
│  A/N: PT MANUT CAFE          │
│                              │
│  Total: Rp 100,000           │
│                              │
│  📸 Upload bukti transfer    │
│                              │
│  [Pilih Gambar]              │
│  [Submit Order]              │
└──────────────────────────────┘
```

---

## ⏱️ EXPECTED RESPONSE TIME

| Payment Method | Confirmation Time | Auto/Manual |
|----------------|-------------------|-------------|
| Pay at Counter | Instant | Auto (no proof needed) |
| Bank Transfer | 5-30 minutes | Manual (admin verify) |
| E-Wallet | 5-30 minutes | Manual (admin verify) |
| COD | After delivery | Manual (driver confirm) |

**Best Practice:**
- Set expectation ke customer: "Pesanan akan dikonfirmasi dalam 5-30 menit"
- Admin check payment confirmation page every 15-30 min

---

## 🚀 MIGRATION PATH TO AUTO PAYMENT

**Saat ready untuk payment gateway:**

```typescript
// BEFORE (Manual):
payment: {
  method: 'BANK_TRANSFER',
  status: 'PENDING',
  metadata: {
    proofUrl: '/uploads/...'
  }
}

// AFTER (Auto via Midtrans):
payment: {
  method: 'E_WALLET',
  status: 'PAID',  // Auto-updated via webhook
  metadata: {
    snap_token: 'xxx',
    transaction_id: 'xxx',
    payment_type: 'gopay'
  }
}
```

**Change required:**
1. Add Midtrans SDK to mobile app
2. Replace upload proof with Midtrans snap payment
3. Setup webhook handler
4. Keep manual payment as fallback option

---

## 📊 ANALYTICS & MONITORING

**Admin Dashboard Should Show:**

```
┌─────────────────────────────────┐
│  PAYMENT STATUS (Today)         │
│                                 │
│  ⏳ Pending: 5 orders           │
│  ✅ Approved: 23 orders         │
│  ❌ Rejected: 1 order           │
│                                 │
│  Average approval time: 12 min  │
└─────────────────────────────────┘
```

---

## 🔒 SECURITY CONSIDERATIONS

**File Upload Security:**
- ✅ Only allow image files (JPG, PNG, WEBP)
- ✅ Max file size: 5MB
- ✅ File rename on upload (prevent overwrite)
- ✅ Store in `/public/uploads/payments/` (accessible via URL)
- ❌ No executable files allowed

**Payment Verification:**
- Manual verification by trusted staff only
- Check amount, account number, timestamp
- Reject suspicious transfers

---

## 🎯 PROS & CONS

### **PROS (Manual Payment):**
- ✅ **0% Transaction Fee** (no payment gateway)
- ✅ Fast implementation (no API integration)
- ✅ Flexible (any bank/e-wallet)
- ✅ Test market demand dulu

### **CONS:**
- ❌ Requires manual admin work (15-30 min per order)
- ❌ Slower confirmation (not instant)
- ❌ Human error possible (wrong approval)
- ❌ Doesn't scale well (>100 orders/day)

### **WHEN TO SWITCH TO AUTO PAYMENT:**
- Order volume > 50-100/day
- Admin overwhelmed with verification
- Want better customer experience (instant)
- Revenue justifies 2% fee

---

## 📞 SUPPORT & TROUBLESHOOTING

**Common Issues:**

**Q: Customer upload bukti tapi tidak muncul di admin?**
A: Check `/public/uploads/payments/` folder. Pastikan Next.js serve static files.

**Q: Admin approve tapi order masih PENDING?**
A: Check API `/api/transactions/[id]` route. Pastikan update logic benar.

**Q: File upload error "File too large"?**
A: Increase Next.js body size limit di `next.config.js`:
```javascript
module.exports = {
  api: {
    bodyParser: {
      sizeLimit: '10mb'
    }
  }
}
```

---

## ✅ CHECKLIST

**Before Launch:**
- [ ] Create folder `/public/uploads/payments/`
- [ ] Test upload payment proof
- [ ] Test admin approval flow
- [ ] Add payment account info to mobile app
- [ ] Train staff on payment verification
- [ ] Setup notification system (optional)

**After Launch:**
- [ ] Monitor pending payment queue
- [ ] Track average approval time
- [ ] Collect feedback on payment experience
- [ ] Plan migration to auto payment (if needed)

---

**Created:** December 27, 2025
**Status:** ✅ Ready for Production
**Fee:** 0% (Manual verification)
