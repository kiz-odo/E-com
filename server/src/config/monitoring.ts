/**
 * Error monitoring (Sentry) integration.
 *
 * Sentry is fully optional: it only activates when SENTRY_DSN is configured.
 * Without a DSN every function here is a no-op, so local/dev and test runs are
 * unaffected and never reach out to the network.
 */
import * as Sentry from '@sentry/node';
import { env } from './env';
import logger from './logger';

let initialized = false;

/**
 * Initialise Sentry as early as possible in the process lifecycle.
 * Safe to call when no DSN is set — it simply does nothing.
 */
export function initMonitoring(): void {
    if (initialized) return;

    if (!env.SENTRY_DSN) {
        logger.info('Sentry disabled (no SENTRY_DSN configured)');
        return;
    }

    try {
        Sentry.init({
            dsn: env.SENTRY_DSN,
            environment: env.NODE_ENV,
            tracesSampleRate: env.SENTRY_TRACES_SAMPLE_RATE,
            // Don't send PII automatically; we attach userId explicitly.
            sendDefaultPii: false,
        });
        initialized = true;
        logger.info('Sentry error monitoring initialised', { environment: env.NODE_ENV });
    } catch (error) {
        logger.warn('Failed to initialise Sentry', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
}

/** Whether Sentry is active for this process. */
export function isMonitoringEnabled(): boolean {
    return initialized;
}

/**
 * Report an error to Sentry with optional context. No-op when disabled.
 */
export function captureError(error: unknown, context?: Record<string, unknown>): void {
    if (!initialized) return;
    try {
        Sentry.captureException(error, context ? { extra: context } : undefined);
    } catch {
        // Never let monitoring break the request path.
    }
}

export { Sentry };
