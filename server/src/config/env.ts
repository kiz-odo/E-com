import { z } from 'zod';
import dotenv from 'dotenv';
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  ENABLE_DEV_AUTH_FALLBACK: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  PORT: z.coerce.number().positive().default(5000),
  CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:5173'),
  MIN_ORDER_AMOUNT: z.coerce.number().min(0).default(1000),
  LOYALTY_POINTS_PER_100: z.coerce.number().min(0).default(5),
  FREE_DELIVERY_THRESHOLD: z.coerce.number().min(0).default(3000),
  DELIVERY_FEE: z.coerce.number().min(0).default(250),
  LOW_STOCK_THRESHOLD: z.coerce.number().min(0).default(10),
  METRICS_SECRET: z.string().optional(),
  CSRF_SECRET: z.string().optional(),
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error("❌ Invalid environment variables:", _env.error.format());
  throw new Error("Invalid environment variables");
}

// CRITICAL: Fail fast if dev auth fallback is enabled in production.
// This flag allows plain UID strings as Bearer tokens — a full auth bypass.
if (_env.data.NODE_ENV === 'production' && _env.data.ENABLE_DEV_AUTH_FALLBACK) {
  throw new Error(
    'FATAL: ENABLE_DEV_AUTH_FALLBACK must never be true in production. ' +
    'Remove it from your environment variables immediately.'
  );
}

// Production hardening: the app must not boot without its credentials/secrets, otherwise
// every request fails at runtime (Firebase) or CSRF protection silently uses a dev secret.
// Fail fast here — one clear error at startup beats confusing per-request failures later.
if (_env.data.NODE_ENV === 'production') {
  const requiredInProduction: Record<string, string | undefined> = {
    FIREBASE_PROJECT_ID: _env.data.FIREBASE_PROJECT_ID,
    FIREBASE_CLIENT_EMAIL: _env.data.FIREBASE_CLIENT_EMAIL,
    FIREBASE_PRIVATE_KEY: _env.data.FIREBASE_PRIVATE_KEY,
    CSRF_SECRET: _env.data.CSRF_SECRET,
  };
  const missing = Object.entries(requiredInProduction)
    .filter(([, value]) => !value || value.trim() === '')
    .map(([name]) => name);

  if (missing.length > 0) {
    throw new Error(
      `FATAL: missing required production environment variables: ${missing.join(', ')}`
    );
  }
}

export const env = _env.data;
