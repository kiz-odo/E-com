# Environment Variables Configuration

## Server (.env)

Create a `.env` file in the `server/` directory with the following variables:

```env
# Server Configuration
PORT=5000
NODE_ENV=development
ENABLE_DEV_AUTH_FALLBACK=false

# Firebase Admin SDK
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-service-account-email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# CORS Origins (comma-separated)
CORS_ORIGINS=http://localhost:3000,http://localhost:5173

# Payment Gateway (Payhere - Sri Lanka)
PAYHERE_MERCHANT_ID=your_merchant_id
PAYHERE_SECRET=your_secret_key
PAYHERE_SANDBOX=true  # Set to false in production

# Google Maps API
GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# WhatsApp Business API (Future)
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_ACCESS_TOKEN=your_access_token
WHATSAPP_VERIFY_TOKEN=random_secure_string_for_webhooks

# PDF Generation
COMPANY_NAME="Veggie E-commerce"
COMPANY_ADDRESS="Colombo, Sri Lanka"
COMPANY_EMAIL="info@veggie.lk"
COMPANY_PHONE="+94 77 123 4567"

# Delivery Configuration
FREE_DELIVERY_THRESHOLD=3000
DELIVERY_FEE=250
LOW_STOCK_THRESHOLD=10
```

## Client (.env.local)

Create a `.env.local` file in the `client/` directory:

```env
# Google Maps API (with restrictions)
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# Payment Gateway Public Key
NEXT_PUBLIC_PAYHERE_MERCHANT_ID=your_merchant_id

# API Base URL (change in production)
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## Security Notes

1. **Never commit `.env` files to Git** - they're in `.gitignore`
2. **Firebase Private Key** - Must be formatted with `\n` for newlines
3. **API Keys** - Use separate keys for development and production
4. **Payhere** - Use sandbox mode for testing, production mode only when live
5. **Dev Auth Fallback** - Keep `ENABLE_DEV_AUTH_FALLBACK=false` by default; enable only for intentional local mocking

## Getting API Keys

### Firebase
1. Go to Firebase Console → Project Settings → Service Accounts
2. Generate new private key
3. Download JSON and copy values to `.env`

### Google Maps
1. Go to Google Cloud Console
2. Enable Maps JavaScript API and Places API
3. Create API key with HTTP referrer restrictions

### Payhere
1. Register at https://www.payhere.lk/
2. Complete merchant verification
3. Get credentials from Dashboard → Settings

### WhatsApp Business API
1. Meta Business Account required
2. Apply for WhatsApp Business API access
3. Takes 1-2 weeks for approval
