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
  SENTRY_DSN: z.string().optional(),
  SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.1),
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error("❌ Invalid environment variables:", _env.error.format());
  throw new Error("Invalid environment variables");
}

export const env = _env.data;
