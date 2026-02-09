# POS System Manut

Sistem Point of Sale (POS) lengkap dengan web application untuk Admin dan Kasir, serta mobile application untuk Customer.

## Technology Stack

- **Frontend Web**: Next.js 14 + React + TypeScript
- **Mobile**: Flutter + Dart
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL + Prisma ORM
- **Cache**: Redis
- **Containerization**: Docker + Docker Compose
- **Styling**: TailwindCSS

## Project Structure

```
Manut_App/
├── manut-web/           # Next.js Web Application (Admin + Kasir + API)
├── manut-mobile/        # Flutter Mobile Application (Customer)
└── docker/             # Docker configuration files
```

## Getting Started

### Prerequisites

- Node.js 20+
- Flutter SDK 3.0+
- Docker & Docker Compose
- PostgreSQL 15+ (if running without Docker)

### Development Setup

#### Option 1: Using Docker (Recommended)

1. **Start all services**:
   ```bash
   cd docker
   docker-compose up -d
   ```

2. **Run Prisma migrations**:
   ```bash
   cd manut-web
   npx prisma migrate dev
   ```

3. **Access the application**:
   - Admin Web: http://localhost:3000/admin
   - Kasir Web: http://localhost:3000/kasir
   - API: http://localhost:3000/api

#### Option 2: Manual Setup

1. **Setup PostgreSQL Database**:
   ```bash
   # Create database
   createdb manut_db
   ```

2. **Setup Next.js Web Application**:
   ```bash
   cd manut-web
   npm install
   
   # Copy environment file
   cp .env.example .env.local
   
   # Update DATABASE_URL in .env.local
   # Run Prisma migrations
   npx prisma migrate dev
   
   # Generate Prisma Client
   npx prisma generate
   
   # Start development server
   npm run dev
   ```

3. **Setup Flutter Mobile Application**:
   ```bash
   cd manut-mobile
   flutter pub get
   flutter run
   ```

## Database Schema

The system uses the following main entities:
- **User**: Staff accounts (Admin, Manager, Cashier)
- **Store**: Multiple branch support
- **Product**: Product catalog with categories
- **Inventory**: Stock management per store
- **Customer**: Customer database with loyalty points
- **Transaction**: Sales transactions
- **Payment**: Payment processing

View full schema: [prisma/schema.prisma](./manut-web/prisma/schema.prisma)

## API Documentation

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/session` - Get current session

### Products
- `GET /api/products` - List all products
- `POST /api/products` - Create product (Admin)
- `PUT /api/products/:id` - Update product (Admin)
- `DELETE /api/products/:id` - Delete product (Admin)

### Transactions
- `GET /api/transactions` - List transactions
- `POST /api/transactions` - Create transaction (Kasir)
- `GET /api/transactions/:id` - Get transaction detail

### Inventory
- `GET /api/inventory` - List inventory
- `PUT /api/inventory/:id` - Update stock
- `GET /api/inventory/low-stock` - Low stock alerts

[View full API documentation](./docs/api.md)

## Features

### Admin Web
- Dashboard with analytics and charts
- Product management (CRUD)
- Inventory control
- Transaction history and reports
- Customer database
- Staff management
- Export to Excel/PDF

### Kasir Web
- Product catalog with search
- Shopping cart
- Multiple payment methods
- Transaction history
- Receipt generation
- Barcode scanner support

### Mobile App (Customer)
- Product browsing
- Shopping cart
- Order history
- Loyalty points program
- Mobile payment
- Push notifications

## Development Commands

### Web Application

```bash
cd manut-web

# Development
npm run dev

# Build for production
npm run build
npm start

# Database
npx prisma studio        # Open Prisma Studio (DB GUI)
npx prisma migrate dev   # Create migration
npx prisma generate      # Generate Prisma Client

# Testing
npm test
npm run test:e2e
```

### Mobile Application

```bash
cd manut-mobile

# Run on emulator/device
flutter run

# Build APK (Android)
flutter build apk

# Build iOS
flutter build ios

# Run tests
flutter test
```

### Docker

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f web

# Rebuild services
docker-compose up --build
```

## Environment Variables

Copy `.env.example` to `.env.local` and update the values:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/manut_db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key"
```

## Deployment

### Production Setup

1. **Update environment variables** for production
2. **Build Docker images**:
   ```bash
   docker-compose -f docker-compose.prod.yml build
   ```
3. **Run migrations**:
   ```bash
   npx prisma migrate deploy
   ```
4. **Start services**:
   ```bash
   docker-compose -f docker-compose.prod.yml up -d
   ```

## License

Private - All Rights Reserved

## Support

For support, contact: [your-email@example.com]
