import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import logger from './config/logger';
import swaggerUi from 'swagger-ui-express';

// Load environment variables
dotenv.config();

// Initialise error monitoring as early as possible (no-op without SENTRY_DSN)
import { initMonitoring } from './config/monitoring';
initMonitoring();

import { swaggerSpec } from './config/swagger';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { sanitizeBody } from './middleware/validate';
import { cspMiddleware, hppMiddleware, noSqlInjectionGuard } from './middleware/security';
import { csrfProtection, getCsrfToken } from './middleware/csrf';
import { requestLogger, errorLogger } from './middleware/requestLogger';

// Import routes
import authRoutes from './routes/auth.routes';
import productRoutes from './routes/product.routes';
import categoryRoutes from './routes/category.routes';
import cartRoutes from './routes/cart.routes';
import orderRoutes from './routes/order.routes';
import paymentRoutes from './routes/payment.routes';
import deliveryRoutes from './routes/delivery.routes';
import subscriptionRoutes from './routes/subscription.routes';
import loyaltyRoutes from './routes/loyalty.routes';
import wishlistRoutes from './routes/wishlist.routes';
import reviewRoutes from './routes/review.routes';
import recipeRoutes from './routes/recipe.routes';
import comboRoutes from './routes/combo.routes';
import adminRoutes from './routes/admin.routes';
import notificationRoutes from './routes/notification.routes';
import driverRoutes from './routes/driver.routes';
import paymentWebhookRoutes from './routes/payment-webhook.routes';
import couponRoutes from './routes/coupon.routes';
import analyticsRoutes from './routes/analytics.routes';
import referralRoutes from './routes/referral.routes';
import eventsRoutes from './routes/events.routes';
import searchRoutes from './routes/search.routes';
import { metricsMiddleware, metricsEndpoint } from './services/metrics.service';
import { startQueueProcessor, stopQueueProcessor } from './services/queue.service';
import { shutdownRedis } from './config/redis';

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);

// ─── Global Middleware ────────────────────────────────────────────────
app.set('trust proxy', 1); // Required for rate limiter behind reverse proxy

// Security — CSP (relaxed for Swagger docs, strict everywhere else)
app.use('/api-docs', cspMiddleware(true));
app.use(cspMiddleware());

// Response compression (gzip/brotli)
app.use(compression());

// CORS — origins from environment or default dev origins
const corsOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map(o => o.trim())
    : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5000'];

app.use(cors({
    origin: corsOrigins,
    credentials: true,
}));

// Request logging (skip in test environment)
if (process.env.NODE_ENV !== 'test') {
    app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());              // Required for CSRF double-submit cookies
app.use(requestLogger);               // Structured request/response logging
app.use(sanitizeBody);                // XSS protection on all request bodies
app.use(hppMiddleware);               // HTTP Parameter Pollution protection
app.use(noSqlInjectionGuard);         // NoSQL injection prevention
app.use(csrfProtection);              // CSRF protection (skips webhooks/docs/safe methods)
app.use('/api', apiLimiter);
app.use(metricsMiddleware);                // Prometheus metrics collection

// ─── Swagger API Documentation ───────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: `
    .swagger-ui .topbar { display: none }
    .swagger-ui .info .title { font-size: 2em; }
  `,
    customSiteTitle: '🥬 Veggie E-Commerce API Documentation',
    swaggerOptions: {
        persistAuthorization: true,
        docExpansion: 'none',
        filter: true,
        tagsSorter: 'alpha',
    },
}));

// ─── CSRF Token Endpoint ──────────────────────────────────────────────
app.get('/api/csrf-token', getCsrfToken);

// ─── API Routes ───────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/loyalty', loyaltyRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/combos', comboRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/payment-webhook', paymentWebhookRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/search', searchRoutes);

// ─── Prometheus Metrics Endpoint ─────────────────────────────────────
app.get('/metrics', (req, res, next) => {
    const key = req.headers['x-metrics-key'];
    const secret = process.env.METRICS_SECRET;

    // Reject if no secret configured or no key provided
    if (!secret || typeof key !== 'string') {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    // Timing-safe comparison to prevent timing attacks
    try {
        const keyBuf = Buffer.from(key);
        const secretBuf = Buffer.from(secret);
        if (keyBuf.length !== secretBuf.length ||
            !require('crypto').timingSafeEqual(keyBuf, secretBuf)) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
    } catch {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    next();
}, metricsEndpoint);


// ─── Health Check ─────────────────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
    let dbStatus = 'unknown';
    let redisStatus = 'unknown';
    try {
        const { db } = await import('./config/firebase');
        await db.collection('_health').limit(1).get();
        dbStatus = 'connected';
    } catch {
        dbStatus = 'disconnected';
    }
    try {
        const { getRedis } = await import('./config/redis');
        const redis = await getRedis();
        redisStatus = redis.status === 'ready' ? 'connected' : 'in-memory-fallback';
    } catch {
        redisStatus = 'in-memory-fallback';
    }

    const healthy = dbStatus === 'connected';
    res.status(healthy ? 200 : 503).json({
        success: healthy,
        message: healthy ? 'Veggie E-Commerce API is running!' : 'API is degraded',
        version: '1.1.0',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
        database: dbStatus,
        redis: redisStatus,
        uptime: Math.floor(process.uptime()),
        memory: {
            rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + 'MB',
            heap: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB',
        },
    });
});

// Kubernetes readiness probe — only 200 when DB is ready
app.get('/api/ready', async (_req, res) => {
    try {
        const { db } = await import('./config/firebase');
        await db.collection('_health').limit(1).get();
        res.status(200).json({ ready: true });
    } catch {
        res.status(503).json({ ready: false });
    }
});

// Kubernetes liveness probe — always 200 if process alive
app.get('/api/live', (_req, res) => {
    res.status(200).json({ alive: true, uptime: Math.floor(process.uptime()) });
});

// ─── Root redirect to docs ────────────────────────────────────────────
app.get('/', (_req, res) => {
    res.redirect('/api-docs');
});

// ─── Error Handling ───────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorLogger);
app.use(errorHandler);

// ─── Start Server (skipped in test environment) ──────────────────────
if (process.env.NODE_ENV !== 'test') {
    const server = app.listen(PORT, () => {
        logger.info(`Veggie E-Commerce API Server started`, {
            port: PORT,
            environment: process.env.NODE_ENV || 'development',
            docs: `http://localhost:${PORT}/api-docs`,
            health: `http://localhost:${PORT}/api/health`,
            metrics: `http://localhost:${PORT}/metrics`,
        });

        // Start background job processor
        startQueueProcessor();
    });

    // ─── Graceful Shutdown ────────────────────────────────────────────────
    const shutdown = async (signal: string) => {
        logger.info(`${signal} received. Shutting down gracefully...`);

        // Stop accepting new requests
        server.close(async () => {
            // Cleanup background services
            stopQueueProcessor();
            await shutdownRedis();
            logger.info('Server closed. Goodbye!');
            process.exit(0);
        });

        // Force exit after 10 seconds
        setTimeout(() => {
            logger.error('Forced shutdown after timeout');
            process.exit(1);
        }, 10_000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
}

export default app;
