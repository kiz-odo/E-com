# 🥬 Veggie E-Commerce Platform

A modern, full-stack e-commerce platform for fresh vegetables and groceries, built with Next.js 14 App Router, Express, and Firebase.

## 🚀 Architecture
- **Frontend**: Next.js 14, React 18, Tailwind CSS, shadcn/ui
- **Backend**: Node.js, Express, Firebase Admin SDK
- **Database**: Firestore
- **Caching**: Redis
- **Authentication**: Firebase Auth (JWT)

## 🛠️ Getting Started

### Prerequisites
- Node.js 18+
- Firebase Project & Service Account
- Redis (optional, local or Docker)

### Installation
1. Clone the repository
2. Install dependencies:
   ```bash
   cd client && npm install
   cd ../server && npm install
   ```
3. Set up environment variables based on `.env.example`.
4. Rotate Firebase Credentials if necessary.

### Running Locally
You can use Docker Compose to spin up the entire stack:
```bash
docker-compose up --build
```

Or run manually:
```bash
# Terminal 1: Backend
cd server && npm run dev

# Terminal 2: Frontend
cd client && npm run dev
```

## 🔐 Security Features
- CSRF Protection
- DOMPurify explicitly cleans inputs
- API Rate Limiting & HPP Protection
- Strict Zod Environment Validation

## 🧪 Testing
```bash
cd client && npm test
```

## 📦 Deployment
Kubernetes manifests are located in `k8s/` for production deployment.
