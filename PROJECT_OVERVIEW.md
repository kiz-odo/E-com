# Veggie E-Commerce Project Overview

_Last updated: 2026-03-24_

## 1. Project Summary

This repository contains a full-stack vegetable e-commerce platform with:

- Frontend: Next.js (App Router) + React + TypeScript
- Backend: Express + TypeScript + Firebase Admin
- Infra: Docker Compose, optional Nginx reverse proxy, Prometheus + Grafana profiles
- Focus areas: bilingual commerce flows, admin operations, delivery workflows, and observability

---

## 2. Repository Structure

- `client/` -> Web app (customer + admin + driver UI)
- `server/` -> REST API and business logic
- `k8s/` -> Kubernetes deployment manifests
- `nginx/` -> Reverse proxy config
- `monitoring/` -> Prometheus config
- `docker-compose.yml` -> Local/production-like multi-service orchestration

---

## 3. Frontend (client)

### Tech Stack

- Next.js `16.1.6`
- React `19.2.3`
- TypeScript
- Tailwind CSS v4 + Radix UI ecosystem
- Framer Motion animations
- Firebase client SDK

### Implemented Pages / Routes (App Router)

Customer-facing and account flows:

- `/` (home)
- `/products`, `/products/[id]`
- `/categories`
- `/deals`
- `/cart`
- `/checkout`
- `/orders`, `/orders/[id]`
- `/wishlist`
- `/recipes`, `/recipes/[id]`
- `/subscriptions`, `/subscriptions/new`
- `/notifications`
- `/account`
- `/login`, `/register`
- `/offline` (PWA/offline experience)

Role-specific sections:

- `/admin`
- `/admin/products`
- `/admin/categories`
- `/admin/orders`
- `/admin/users`
- `/admin/coupons`
- `/admin/combos`
- `/driver`

### Frontend Architecture Highlights

- Context-based state layers in `app/context/`:
  - `AuthContext`
  - `CartContext`
  - `LanguageContext`
  - `NotificationContext`
- Reusable UI in `components/` (hero, navbar, product cards, search, sections, etc.)
- SEO/PWA support:
  - `app/manifest.ts`
  - `app/robots.ts`
  - `app/sitemap.ts`
  - `components/pwa/service-worker-registration.tsx`
  - `public/sw.js`, `public/manifest.json`

### Frontend Testing

- Unit/component tests with Vitest + Testing Library
- E2E tests with Playwright (`client/e2e/`)

---

## 4. Backend (server)

### Tech Stack

- Node.js + Express
- TypeScript
- Firebase Admin (Firestore/Auth usage)
- Zod validation
- Swagger/OpenAPI docs
- Redis integration + in-memory fallback handling

### Implemented API Modules

Mounted under `/api/*`:

- `auth`
- `products`
- `categories`
- `cart`
- `orders`
- `payments`
- `payment-webhook`
- `delivery`
- `subscriptions`
- `loyalty`
- `wishlist`
- `reviews`
- `recipes`
- `combos`
- `admin`
- `notifications`
- `driver`
- `coupons`
- `analytics`
- `referrals`
- `events`

### Platform / Ops Endpoints

- API docs: `/api-docs`
- Health: `/api/health`
- Readiness: `/api/ready`
- Liveness: `/api/live`
- Metrics: `/metrics`

### Backend Security and Reliability

Global middleware includes:

- CSP policy
- Compression
- CORS (configurable origins)
- Rate limiting
- Body sanitization and HPP protection
- NoSQL injection guard
- CSRF protection with token endpoint
- Structured request/error logging
- Graceful shutdown hooks

### Backend Testing and Tooling

- Jest + Supertest test setup
- Seed script (`npm run seed`)
- Build/start/dev scripts in TypeScript pipeline

---

## 5. DevOps and Deployment

## Docker Compose Services

Default profile:

- `redis`
- `server`
- `client`

Optional profiles:

- `production`: `nginx`
- `monitoring`: `prometheus`, `grafana`

Other deployment assets:

- `k8s/deployment.yaml`
- `nginx/nginx.conf`
- `monitoring/prometheus.yml`

---

## 6. Environment and Configuration

Documentation available:

- `ENV_SETUP.md` -> Environment variable requirements for server/client
- `INSTALLATION_GUIDE.md` -> Setup/verification guide

Typical local URLs:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`
- API docs: `http://localhost:5000/api-docs`

---

## 7. NPM Scripts (Quick Reference)

### Client

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run lint`
- `npm run test`
- `npm run test:e2e`

### Server

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run seed`
- `npm run lint`
- `npm run test`
- `npm run backup`

---

## 8. Current State (High-Level)

The project is already in an advanced implementation stage with:

- A broad frontend route surface for customer/admin/driver journeys
- A large backend API surface (21 mounted modules)
- Security middleware and operational endpoints in place
- Containerized execution path with optional monitoring stack
- Both unit/integration and E2E testing setup included

This makes the repository suitable for continued feature completion, hardening, and deployment iteration rather than greenfield setup.
