# 🥬 Veggie E-Commerce Backend API

A comprehensive bilingual (Sinhala/English) vegetable e-commerce backend built with **Node.js + Express + TypeScript + Firebase**.

## 🚀 Quick Start

### Prerequisites
- **Node.js** v18+ installed
- **Firebase** project (recommended; dev auth fallback requires explicit opt-in)

### Step-by-Step Setup

```bash
# 1. Navigate to the server directory
cd e:/E-com/server

# 2. Install dependencies
npm install

# 3. Configure environment variables
# Edit .env with your Firebase credentials
# Keep ENABLE_DEV_AUTH_FALLBACK=false unless intentionally mocking auth locally

# 4. Seed the database with sample data
npm run seed

# 5. Start the development server
npm run dev
```

### 🌐 Access the Application

| URL | Description |
|-----|-------------|
| http://localhost:5000 | Redirects to API docs |
| http://localhost:5000/api-docs | 📚 **Swagger API Documentation** |
| http://localhost:5000/api/health | Health check endpoint |

## 📚 API Modules (16 Total)

| Module | Base Path | Endpoints |
|--------|-----------|-----------|
| Auth | `/api/auth` | Register, Login, Profile, Address |
| Products | `/api/products` | CRUD, Search (bilingual), Filter |
| Categories | `/api/categories` | CRUD for product categories |
| Cart | `/api/cart` | Persistent shopping cart |
| Orders | `/api/orders` | Create, History, Status, Cancel |
| Payments | `/api/payments` | COD, Bank Transfer, Online |
| Delivery | `/api/delivery` | Area validation, Scheduling, Fees |
| Subscriptions | `/api/subscriptions` | Weekly/Monthly veggie boxes |
| Loyalty | `/api/loyalty` | Points balance, Redemption |
| Wishlist | `/api/wishlist` | Save for later |
| Reviews | `/api/reviews` | Product ratings, Admin moderation |
| Recipes | `/api/recipes` | Recipe suggestions per product |
| Combos | `/api/combos` | Bundle deals (Soup Pack, etc.) |
| Admin | `/api/admin` | Dashboard, Analytics, Invoices |
| Notifications | `/api/notifications` | Push, WhatsApp integration |
| Driver | `/api/driver` | Delivery management, Routes |

## 🌱 Seed Data

| Data | Count |
|------|-------|
| Categories | 4 (Vegetables, Fruits, Leafy Greens, Spices) |
| Products | 17 (with Sinhala/English names) |
| Combos | 5 (Soup Pack, Curry Pack, etc.) |
| Recipes | 5 (Wambatu Moju, Carrot Curry, etc.) |
| Delivery Areas | 3 (Colombo, Dehiwala, Nugegoda) |
| Users | 4 (1 Admin, 2 Customers, 1 Driver) |

### Test Accounts
- **Admin**: admin@veggie-ecom.lk
- **Customer**: dev@veggie-ecom.lk (250 loyalty points)
- **Driver**: driver@veggie-ecom.lk

## 🔧 Scripts

```bash
npm run dev      # Start development server (with hot reload)
npm run build    # Build TypeScript to JavaScript
npm run start    # Start production server
npm run seed     # Seed database with sample data
```

## 🏗️ Tech Stack

- **Runtime**: Node.js + TypeScript
- **Framework**: Express.js
- **Database**: Firebase Firestore
- **Auth**: Firebase Authentication
- **Docs**: Swagger / OpenAPI 3.0
- **Security**: Helmet, CORS, Rate Limiting
