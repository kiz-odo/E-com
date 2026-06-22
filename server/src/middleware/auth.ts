import { Request, Response, NextFunction } from 'express';
import { auth, db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import logger from '../config/logger';
import { blacklistTokenInRedis, isTokenBlacklistedInRedis } from '../config/redis';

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
 * - Mock user paths are guarded by ENABLE_DEV_AUTH_FALLBACK — they CANNOT activate in production unless explicitly enabled.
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

        // Never put JWTs in URLs for general routes (Referrer logs, analytics). Only the
        // SSE stream accepts `?token=` because EventSource cannot set headers; clients
        // should prefer Authorization on /api/events/stream via fetch-based SSE.
        // Match on the URL PATH only — strip the query string so a token can't be smuggled
        // onto an arbitrary endpoint by putting "/events/stream" in a query parameter value.
        // Guard against a missing originalUrl (defensive; also keeps this safe under tests).
        const requestPathname = (req.originalUrl ?? '').split('?')[0];
        const allowQueryToken =
            req.method === 'GET' &&
            typeof req.query?.token === 'string' &&
            (req.path === '/stream' || requestPathname.endsWith('/events/stream'));

        if ((!token || token.trim() === '') && allowQueryToken) {
            token = req.query.token as string;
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
                message: 'Authentication required. Send `Authorization: Bearer <Firebase ID token>`.',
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
 * Fetch the current role and isActive status from Firestore, cached in Redis (60s TTL).
 * Prevents demoted/deactivated users from retaining elevated access until their JWT expires.
 */
const getVerifiedUserMeta = async (uid: string): Promise<{ role: string; isActive: boolean }> => {
    const { getFromCache, setInCache } = await import('../config/redis');
    const cacheKey = `user_meta:${uid}`;
    const cached = await getFromCache(cacheKey);
    if (cached) {
        try { return JSON.parse(cached); } catch { /* fall through */ }
    }
    const userDoc = await db.collection(COLLECTIONS.USERS).doc(uid).get();
    const meta = {
        role: userDoc.exists ? (userDoc.data()?.role || 'customer') : 'customer',
        isActive: userDoc.exists ? (userDoc.data()?.isActive !== false) : true,
    };
    await setInCache(cacheKey, JSON.stringify(meta), 60);
    return meta;
};

/**
 * Middleware to check if user has admin role.
 * Re-validates role against Firestore (cached 60s) to catch recent demotions.
 */
export const requireAdmin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
        res.status(403).json({ success: false, message: 'Access denied.' });
        return;
    }

    try {
        const meta = await getVerifiedUserMeta(req.user.uid);

        if (!meta.isActive) {
            res.status(403).json({ success: false, message: 'Account is deactivated.' });
            return;
        }

        if (meta.role !== 'admin') {
            logger.warn('Auth: Unauthorized admin access attempt', {
                uid: req.user.uid,
                ip: req.ip,
                path: req.path,
                tokenRole: req.user.role,
                firestoreRole: meta.role,
            });
            res.status(403).json({
                success: false,
                message: 'Access denied. Admin privileges required.',
            });
            return;
        }

        req.user.role = meta.role;
        next();
    } catch (error: unknown) {
        // Fail CLOSED: never fall back to the (possibly stale) token claim — a demoted or
        // deactivated user must not regain admin access during a Firestore/Redis outage.
        logger.error('Auth: requireAdmin re-validation failed; denying access', {
            uid: req.user.uid,
            error: error instanceof Error ? error.message : String(error),
        });
        res.status(503).json({
            success: false,
            message: 'Unable to verify privileges right now. Please try again shortly.',
        });
    }
};

/**
 * Middleware to check if user has driver role.
 * Admins can also access driver routes.
 * Re-validates role against Firestore (cached 60s).
 */
export const requireDriver = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
        res.status(403).json({ success: false, message: 'Access denied.' });
        return;
    }

    try {
        const meta = await getVerifiedUserMeta(req.user.uid);

        if (!meta.isActive) {
            res.status(403).json({ success: false, message: 'Account is deactivated.' });
            return;
        }

        if (meta.role !== 'driver' && meta.role !== 'admin') {
            res.status(403).json({
                success: false,
                message: 'Access denied. Driver privileges required.',
            });
            return;
        }

        req.user.role = meta.role;
        next();
    } catch (error: unknown) {
        // Fail CLOSED: do not fall back to the (possibly stale) token claim.
        logger.error('Auth: requireDriver re-validation failed; denying access', {
            uid: req.user.uid,
            error: error instanceof Error ? error.message : String(error),
        });
        res.status(503).json({
            success: false,
            message: 'Unable to verify privileges right now. Please try again shortly.',
        });
    }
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

    if (await isTokenBlacklisted(token)) {
        logger.warn('Auth: Blacklisted token used (requireRecentAuth)', { ip: req.ip });
        res.status(401).json({
            success: false,
            message: 'Token has been invalidated. Please log in again.',
        });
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
