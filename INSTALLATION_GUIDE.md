# Installation Guide - Missing Features

This guide will help you install all required dependencies and complete the remaining 22% of features.

## Prerequisites

- Node.js 18+ installed
- Firebase project setup completed
- Google Maps API key (with Places API enabled)
- Payhere merchant account (optional, for payments)

---

## Step 1: Install Server Dependencies

```bash
cd server
npm install pdfkit @types/pdfkit
npm install axios  # For external API calls
```

---

## Step 2: Install Client Dependencies

```bash
cd client
npm install @react-google-maps/api
npm install recharts  # For admin analytics charts
```

---

## Step 3: Setup Environment Variables

### Server (.env)

Create or update `server/.env`:

```env
# Copy from ENV_SETUP.md
PORT=5000
NODE_ENV=development
ENABLE_DEV_AUTH_FALLBACK=false

# Firebase (from your Firebase console)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-service-account-email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Payment Gateway
PAYHERE_MERCHANT_ID=your_merchant_id  # Get from payhere.lk
PAYHERE_SECRET=your_secret_key
PAYHERE_SANDBOX=true

# Google Maps
GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# Company Info (for PDFs)
COMPANY_NAME="Veggie E-commerce"
COMPANY_ADDRESS="Colombo, Sri Lanka"
COMPANY_EMAIL="info@veggie.lk"
COMPANY_PHONE="+94 77 123 4567"
```

### Client (.env.local)

Create `client/.env.local`:

```env
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
NEXT_PUBLIC_PAYHERE_MERCHANT_ID=your_merchant_id
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

---

## Step 4: Update Server Routes

Add the payment webhook route to `server/src/app.ts`:

```typescript
// Add this import at the top
import paymentWebhookRoutes from './routes/payment-webhook.routes';

// Add this route with other routes (around line 96)
app.use('/api/payment-webhook', paymentWebhookRoutes);
```

---

## Step 5: Generate PWA Icons

You need to create the following icon files in `client/public/`:

1. **icon-192.png** (192x192px)
2. **icon-512.png** (512x512px)  
3. **og-image.png** (1200x630px for social sharing)

**Quick Way:**
- Use https://realfavicongenerator.net/
- Or create a simple square with your brand color (#16a34a - green)
- Add a vegetable emoji or logo

---

## Step 6: Test Installation

### Test Server
```bash
cd server
npm run dev
```

Should see: `🥬 Veggie E-Commerce API Server` running on port 5000

### Test Client
```bash
cd client
npm run dev
```

Should see: Next.js running on port 3000

---

## Step 7: Verify Features

### ✅ PWA
- Open DevTools → Application → Manifest
- Should see "Veggie" manifest with icons

### ✅ SEO
- View page source → Should see Open Graph tags
- Visit http://localhost:3000/sitemap.xml
- Visit http://localhost:3000/robots.txt

### ✅ Google Maps (after env setup)
- Go to checkout page
- Should see map and location picker

### ✅ PDF Invoices
- Admin panel → Orders → Generate invoice
- Should download a PDF file

### ✅ Payhere (requires merchant account)
- Checkout → Select online payment
- Should see Payhere payment modal

---

## Common Issues & Fixes

### 1. Google Maps Not Loading
**Error:** "Loading maps failed"
**Fix:**
- Verify `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is set
- Enable "Maps JavaScript API" and "Places API" in Google Cloud Console
- Add `localhost` to API key restrictions

### 2. PDF Generation Fails
**Error:** "Cannot find module 'pdfkit'"
**Fix:**
```bash
cd server
npm install pdfkit @types/pdfkit
```

### 3. Payhere Not Working
**Error:** "Payment gateway not loaded"
**Fix:**
- Check `NEXT_PUBLIC_PAYHERE_MERCHANT_ID` is set
- Verify sandbox mode is enabled for testing
- Check browser console for script loading errors

### 4. PWA Not Installing
**Error:** Can't add to home screen
**Fix:**
- Ensure manifest.json is accessible at `/manifest.json`
- Create the icon files (192px and 512px)
- Use HTTPS in production (PWA requires secure context)

---

## Production Checklist

Before going live:

- [ ] Change `PAYHERE_SANDBOX=false`
- [ ] Update `NODE_ENV=production`
- [ ] Set actual domain in `metadataBase` (layout.tsx)
- [ ] Create actual icon files (not just placeholders)
- [ ] Add Google verification code
- [ ] Setup SSL certificate (HTTPS required for PWA)
- [ ] Test all payment methods with real accounts
- [ ] Enable production Firebase credentials
- [ ] Setup WhatsApp Business API (if using)

---

## Next Steps

1. **Install dependencies** (Steps 1-2)
2. **Configure environment** (Step 3)
3. **Update server routes** (Step 4)
4. **Create icons** (Step 5)
5. **Test everything** (Steps 6-7)

After installation, run the comprehensive tests in the implementation plan!
