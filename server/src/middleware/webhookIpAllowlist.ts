import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';

/**
 * PayHere webhook IP allowlist.
 * These are the IPs that PayHere's payment notification service sends webhooks from.
 * Source: PayHere developer documentation.
 *
 * Update this list if PayHere publishes new IPs.
 * Set PAYHERE_WEBHOOK_IPS env var to override (comma-separated).
 */
const DEFAULT_PAYHERE_IPS = [
    '66.29.141.219',
    '18.136.156.17',
    '52.77.82.67',
];

function getPayhereAllowedIps(): string[] {
    const envIps = process.env.PAYHERE_WEBHOOK_IPS;
    if (envIps) {
        return envIps.split(',').map(ip => ip.trim()).filter(Boolean);
    }
    return DEFAULT_PAYHERE_IPS;
}

function normalizeIp(ip: string | undefined): string {
    if (!ip) return '';
    // Handle IPv6-mapped IPv4 addresses (e.g., ::ffff:192.168.1.1)
    if (ip.startsWith('::ffff:')) {
        return ip.substring(7);
    }
    return ip;
}

/**
 * Middleware to restrict webhook endpoints to known PayHere IPs.
 * In development/test mode, all IPs are allowed to facilitate local testing.
 * In production, only whitelisted IPs are permitted.
 */
export const webhookIpAllowlist = (req: Request, res: Response, next: NextFunction): void => {
    // Skip IP validation in development and test
    if (process.env.NODE_ENV !== 'production') {
        return next();
    }

    const clientIp = normalizeIp(req.ip);
    const allowedIps = getPayhereAllowedIps();

    if (!clientIp || !allowedIps.includes(clientIp)) {
        logger.warn('Webhook: Rejected request from unauthorized IP', {
            ip: clientIp,
            path: req.path,
            allowedIps,
        });
        res.status(403).json({
            success: false,
            message: 'Forbidden',
        });
        return;
    }

    next();
};
