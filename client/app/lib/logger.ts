/**
 * Centralized client-side logger.
 *
 * In development: logs to browser console as normal.
 * In production: silently discards debug noise. Errors are reported
 * via the error-telemetry service (POST /api/events/client-error).
 *
 * Usage:
 *   import { clientLogger } from '@/app/lib/logger';
 *   clientLogger.error('Something failed', error);
 */

import { reportClientError } from './error-telemetry';

const isDev = process.env.NODE_ENV === 'development';

export const clientLogger = {
    /** Log errors — visible in dev console, silently reported in prod */
    error: (...args: unknown[]) => {
        if (isDev) {
            console.error(...args);
        } else {
            // Report to telemetry in production
            const message = args
                .map((a) => (a instanceof Error ? a.message : String(a)))
                .join(' ');
            reportClientError(new Error(message), { source: 'window-error' });
        }
    },

    /** Warnings — dev only, suppressed in prod */
    warn: (...args: unknown[]) => {
        if (isDev) {
            console.warn(...args);
        }
    },

    /** Info — dev only, suppressed in prod */
    info: (...args: unknown[]) => {
        if (isDev) {
            console.info(...args);
        }
    },
};
