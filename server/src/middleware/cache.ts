import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import logger from '../config/logger';
import { getFromCache, setInCache, invalidateCachePattern, getRedis } from '../config/redis';

/**
 * Cache entry structure
 */
interface CacheEntry {
    data: unknown;
    etag: string;
    timestamp: number;
    ttl: number;
}

const DEFAULT_TTL = 5 * 60; // 5 minutes in seconds

/**
 * Generate ETag from data.
 */
function generateETag(data: unknown): string {
    return crypto
        .createHash('md5')
        .update(JSON.stringify(data))
        .digest('hex');
}

/**
 * Cache key generator from request path and query.
 */
function getCacheKey(req: Request): string {
    const sortedQuery = Object.keys(req.query)
        .sort()
        .map(k => `${k}=${req.query[k]}`)
        .join('&');
    return `${req.path}?${sortedQuery}`;
}

/**
 * API response caching middleware backed by Redis.
 * Only caches GET requests. Supports ETag / If-None-Match.
 *
 * Usage:
 *   router.get('/products', cacheMiddleware(60), productController.getAll);
 *
 * @param ttlSeconds Cache TTL in seconds (default: 300 = 5 minutes)
 */
export function cacheMiddleware(ttlSeconds: number = DEFAULT_TTL) {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        // Only cache GET requests
        if (req.method !== 'GET') {
            return next();
        }

        // Don't cache authenticated admin requests (they may see different data)
        if (req.user?.role === 'admin') {
            return next();
        }

        const key = getCacheKey(req);

        try {
            const cachedValue = await getFromCache(key);
            if (cachedValue) {
                const entry = JSON.parse(cachedValue) as CacheEntry;
                
                // Ensure the entry is still valid (ttl fallback check)
                if ((Date.now() - entry.timestamp) < entry.ttl) {
                    const clientEtag = req.headers['if-none-match'];
                    if (clientEtag === entry.etag) {
                        res.status(304).end();
                        return;
                    }

                    res.set({
                        'X-Cache': 'HIT',
                        'ETag': entry.etag,
                        'Cache-Control': `public, max-age=${Math.floor(entry.ttl / 1000)}`,
                    });
                    res.json(entry.data);
                    return;
                }
            }
        } catch (error) {
            logger.error('Cache read error', { error });
            // Fall through to normal response on cache error
        }

        // Intercept res.json to cache the response
        const originalJson = res.json.bind(res);
        res.json = (body: unknown): Response => {
            // Only cache successful responses
            if (res.statusCode >= 200 && res.statusCode < 300) {
                const etag = generateETag(body);
                const entry: CacheEntry = {
                    data: body,
                    etag,
                    timestamp: Date.now(),
                    ttl: ttlSeconds * 1000,
                };
                
                // Fire and forget cache set so we don't delay the response
                setInCache(key, JSON.stringify(entry), ttlSeconds).catch((error: unknown) => {
                    logger.error('Cache write error', {
                        error: error instanceof Error ? error.message : String(error),
                    });
                });

                res.set({
                    'X-Cache': 'MISS',
                    'ETag': etag,
                    'Cache-Control': `public, max-age=${ttlSeconds}`,
                });
            }
            return originalJson(body);
        };

        next();
    };
}

/**
 * Invalidate cache entries matching a prefix.
 * Call this after write operations (POST/PUT/DELETE).
 *
 * @param pathPrefix e.g. '/api/products'
 */
export async function invalidateCache(pathPrefix: string): Promise<void> {
    try {
        await invalidateCachePattern(`${pathPrefix}*`);
        logger.debug(`Cache invalidated for prefix: ${pathPrefix}`);
    } catch (error) {
        logger.error('Cache invalidation error', { error });
    }
}

/**
 * Clear entire cache.
 */
export async function clearCache(): Promise<void> {
    try {
        const redis = await getRedis();
        const keys = await redis.keys('cache:*');
        if (keys.length > 0) {
            await redis.del(keys);
        }
        logger.debug('Full API Cache cleared');
    } catch (error) {
        logger.error('Cache clear error', { error });
    }
}

/**
 * Get cache statistics.
 */
export async function getCacheStats(): Promise<{ size: number; maxSize: string; hitRate: string }> {
    try {
        const redis = await getRedis();
        const keys = await redis.keys('cache:*');
        return {
            size: keys.length,
            maxSize: 'Redis Limit', 
            hitRate: 'N/A', // Requires dedicated hit/miss counters in Redis for real stats
        };
    } catch (error) {
        return { size: 0, maxSize: 'Error', hitRate: 'Error' };
    }
}

/**
 * Static asset caching headers middleware.
 * Sets long cache times for immutable static assets,
 * shorter for HTML/API responses.
 */
export function staticCacheHeaders(req: Request, res: Response, next: NextFunction): void {
    const url = req.url;

    // Immutable assets (fingerprinted by Next.js/webpack)
    if (url.match(/\.(js|css|woff2?|ttf|eot)$/) && url.includes('_next')) {
        res.set('Cache-Control', 'public, max-age=31536000, immutable');
    }
    // Images - cache for 1 day
    else if (url.match(/\.(png|jpg|jpeg|gif|webp|svg|ico)$/)) {
        res.set('Cache-Control', 'public, max-age=86400');
    }
    // API responses - short cache with revalidation
    else if (url.startsWith('/api/')) {
        if (!res.getHeader('Cache-Control')) {
            res.set('Cache-Control', 'no-cache, must-revalidate');
        }
    }
    // HTML - no cache
    else if (url.match(/\.html?$/) || url === '/') {
        res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    }

    next();
}
