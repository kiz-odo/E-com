import { Request, Response, NextFunction } from 'express';
import { auth, db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import logger from '../config/logger';

// Extend Express Request to include user info
declare global {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace Express {
        interface Request {
            user?: {
                uid: string;
                email: string;
                role?: string;
                emailVerified?: boolean;
            };
        }
    }
}

const isDevelopmentEnv = (): boolean => process.env.NODE_ENV === 'development';
const isDevAuthFallbackEnabled = (): boolean =>
    isDevelopmentEnv() && process.env.ENABLE_DEV_AUTH_FALLBACK === 'true';

const getDevFallbackUser = () => ({
    uid: 'dev-user-001',
    email: 'dev@veggie-ecom.lk',
    role: 'customer',
    emailVerified: true,
});

import { blacklistTokenInRedis, isTokenBlacklistedInRedis } from '../config/redis';

/**
 * Add a token to the blacklist (for logout/session invalidation).
 */
export const blacklistToken = async (token: string, expiresInMs: number = 3600000): Promise<void> => {
    await blacklistTokenInRedis(token, Math.ceil(expiresInMs / 1000));
};

/**
 * Check if a token is blacklisted.
 */
const isTokenBlacklisted = async (token: string): Promise<boolean> => {
    return await isTokenBlacklistedInRedis(token);
};

/**
 * Middleware to verify Firebase Auth token.
 * In development mode without a token, creates a mock customer user.
 * 
 * SECURITY NOTES:
 * - Mock user paths are guarded by `isDev` — they CANNOT activate in production.
 * - Token blacklist prevents use of invalidated tokens.
 * - All auth failures are logged for security monitoring.
 * - Email verification status is included in req.user for downstream checks.
 */
export const authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const allowDevAuthFallback = isDevAuthFallbackEnabled();
        const authHeader = req.headers.authorization;
        let token = '';

        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.split('Bearer ')[1];
        }

        if (!token || token.trim() === '') {
            // Mock auth fallback is explicitly opt-in via ENABLE_DEV_AUTH_FALLBACK=true
            if (allowDevAuthFallback) {
                req.user = getDevFallbackUser();
                return next();
            }

            logger.warn('Auth: Missing or malformed authentication token', {
                ip: req.ip,
                path: req.path,
                method: req.method,
            });

            res.status(401).json({
                success: false,
                message: 'Authentication required. Provide a Bearer token or token query parameter.',
            });
            return;
        }

        // Check token blacklist
        if (await isTokenBlacklisted(token)) {
            logger.warn('Auth: Blacklisted token used', { ip: req.ip, path: req.path });
            res.status(401).json({
                success: false,
                message: 'Token has been invalidated. Please log in again.',
            });
            return;
        }

        // JWTs have 3 dot-separated segments. A plain Firestore UID does not.
        const isJwt = token.split('.').length === 3;

        if (!isJwt && allowDevAuthFallback) {
            // Token is a plain UID (sent by client AuthContext in dev mode) — look up directly
            try {
                const userDoc = await db.collection(COLLECTIONS.USERS).doc(token).get();
                if (userDoc.exists) {
                    const userData = userDoc.data()!;
                    req.user = {
                        uid: userData.uid,
                        email: userData.email,
                        role: userData.role || 'customer',
                        emailVerified: userData.emailVerified || false,
                    };
                    return next();
                }
            } catch {
                // fall through to mock user
            }
            req.user = getDevFallbackUser();
            return next();
        }

        // Non-JWT token in production = reject immediately
        if (!isJwt) {
            logger.warn('Auth: Non-JWT token in production', {
                ip: req.ip,
                path: req.path,
                tokenPrefix: token.substring(0, 8) + '...',
            });
            res.status(401).json({
                success: false,
                message: 'Invalid authentication token format.',
            });
            return;
        }

        try {
            const decodedToken = await auth.verifyIdToken(token);

            // Check token age — reject tokens older than 1 hour for sensitive operations
            const tokenAge = Date.now() / 1000 - decodedToken.iat;
            if (tokenAge > 3600) {
                // Token is old but still valid — allow but flag for refresh
                res.setHeader('X-Token-Refresh', 'recommended');
            }

            req.user = {
                uid: decodedToken.uid,
                email: decodedToken.email || '',
                role: decodedToken.role || 'customer',
                emailVerified: decodedToken.email_verified || false,
            };
            next();
        } catch (firebaseError) {
            if (allowDevAuthFallback) {
                req.user = getDevFallbackUser();
                return next();
            }

            logger.warn('Auth: Firebase token verification failed', {
                ip: req.ip,
                path: req.path,
                error: firebaseError instanceof Error ? firebaseError.message : 'Unknown',
            });
            throw firebaseError;
        }
    } catch {
        res.status(401).json({
            success: false,
            message: 'Invalid or expired authentication token.',
        });
    }
};

/**
 * Middleware to require email verification for sensitive operations.
 * Use after authenticate middleware.
 */
export const requireEmailVerified = (req: Request, res: Response, next: NextFunction): void => {
    if (isDevAuthFallbackEnabled()) return next(); // Skip only when explicit dev auth fallback is enabled

    if (!req.user?.emailVerified) {
        res.status(403).json({
            success: false,
            message: 'Email verification required. Please verify your email address.',
        });
        return;
    }
    next();
};

/**
 * Middleware to check if user has admin role.
 * Does NOT auto-grant admin in any mode — proper role check always enforced.
 */
export const requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || req.user.role !== 'admin') {
        logger.warn('Auth: Unauthorized admin access attempt', {
            uid: req.user?.uid,
            ip: req.ip,
            path: req.path,
        });
        res.status(403).json({
            success: false,
            message: 'Access denied. Admin privileges required.',
        });
        return;
    }
    next();
};

/**
 * Middleware to check if user has driver role.
 * Admins can also access driver routes.
 */
export const requireDriver = (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || (req.user.role !== 'driver' && req.user.role !== 'admin')) {
        res.status(403).json({
            success: false,
            message: 'Access denied. Driver privileges required.',
        });
        return;
    }
    next();
};

/**
 * Middleware for sensitive operations (payments, profile changes).
 * Requires recent authentication (token issued within last 5 minutes).
 * Falls back to allowing if token age can't be determined.
 */
export const requireRecentAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (isDevAuthFallbackEnabled()) return next();

    const authHeader = req.headers.authorization;
    if (!authHeader) {
        res.status(401).json({ success: false, message: 'Authentication required.' });
        return;
    }

    const token = authHeader.split('Bearer ')[1];
    if (!token) {
        res.status(401).json({ success: false, message: 'Invalid token.' });
        return;
    }

    try {
        const decodedToken = await auth.verifyIdToken(token);
        const tokenAge = Date.now() / 1000 - decodedToken.auth_time;
        
        // Require re-authentication if last auth was more than 5 minutes ago
        if (tokenAge > 300) {
            res.status(403).json({
                success: false,
                message: 'This operation requires recent authentication. Please log in again.',
                code: 'REAUTH_REQUIRED',
            });
            return;
        }
        next();
    } catch {
        res.status(401).json({ success: false, message: 'Invalid token for recent auth verification.' });
        return;
    }
};
