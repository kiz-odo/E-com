import logger from './logger';

/**
 * Redis client configuration.
 * Uses ioredis for production, falls back to in-memory Map for development.
 *
 * Set REDIS_URL in environment for production use.
 * Default: redis://localhost:6379
 */

type RedisLike = {
    get(key: string): Promise<string | null>;
    set(key: string, value: string, mode?: string, duration?: number): Promise<string | null>;
    del(key: string | string[]): Promise<number>;
    incr(key: string): Promise<number>;
    expire(key: string, seconds: number): Promise<number>;
    keys(pattern: string): Promise<string[]>;
    ttl(key: string): Promise<number>;
    flushdb(): Promise<string>;
    quit(): Promise<string>;
    status: string;
};

// In-memory fallback for development/testing
class InMemoryRedis implements RedisLike {
    private store = new Map<string, { value: string; expiry: number | null }>();
    status = 'ready';

    async get(key: string): Promise<string | null> {
        const entry = this.store.get(key);
        if (!entry) return null;
        if (entry.expiry && Date.now() > entry.expiry) {
            this.store.delete(key);
            return null;
        }
        return entry.value;
    }

    async set(key: string, value: string, mode?: string, duration?: number): Promise<string | null> {
        const expiry = mode === 'EX' && duration ? Date.now() + duration * 1000 : null;
        this.store.set(key, { value, expiry });
        return 'OK';
    }

    async del(key: string | string[]): Promise<number> {
        const keys = Array.isArray(key) ? key : [key];
        let count = 0;
        for (const k of keys) {
            if (this.store.delete(k)) count++;
        }
        return count;
    }

    async incr(key: string): Promise<number> {
        const current = await this.get(key);
        const newVal = (parseInt(current || '0', 10) || 0) + 1;
        const entry = this.store.get(key);
        this.store.set(key, { value: String(newVal), expiry: entry?.expiry || null });
        return newVal;
    }

    async expire(key: string, seconds: number): Promise<number> {
        const entry = this.store.get(key);
        if (!entry) return 0;
        entry.expiry = Date.now() + seconds * 1000;
        return 1;
    }

    async keys(pattern: string): Promise<string[]> {
        // Escape regex special chars first, then convert glob * to .*  (prevents ReDoS)
        const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp('^' + escaped.replace(/\*/g, '.*') + '$');
        const result: string[] = [];
        for (const [key, entry] of this.store) {
            if (entry.expiry && Date.now() > entry.expiry) {
                this.store.delete(key);
                continue;
            }
            if (regex.test(key)) result.push(key);
        }
        return result;
    }

    async ttl(key: string): Promise<number> {
        const entry = this.store.get(key);
        if (!entry) return -2;
        if (!entry.expiry) return -1;
        return Math.max(0, Math.floor((entry.expiry - Date.now()) / 1000));
    }

    async flushdb(): Promise<string> {
        this.store.clear();
        return 'OK';
    }

    async quit(): Promise<string> {
        this.store.clear();
        this.status = 'end';
        return 'OK';
    }
}

let redisClient: RedisLike;

async function createRedisClient(): Promise<RedisLike> {
    const redisUrl = process.env.REDIS_URL;

    if (process.env.NODE_ENV === 'test') {
        logger.info('Redis: Using in-memory fallback (set REDIS_URL for production)');
        return new InMemoryRedis();
    }

    if (!redisUrl) {
        if (process.env.NODE_ENV === 'production') {
            // Fail fast: the in-memory fallback is per-process and cleared on restart,
            // which silently breaks token blacklist/revocation and cross-instance caching.
            throw new Error('REDIS_URL must be configured in production');
        }
        logger.info('Redis: Using in-memory fallback (set REDIS_URL for production)');
        return new InMemoryRedis();
    }

    try {
        const Redis = (await import('ioredis')).default;
        const client = new Redis(redisUrl, {
            maxRetriesPerRequest: 3,
            retryStrategy(times: number) {
                if (times > 5) {
                    logger.error('Redis: Max retries reached, giving up');
                    return null;
                }
                return Math.min(times * 200, 2000);
            },
            lazyConnect: true,
        });

        client.on('connect', () => logger.info('Redis: Connected'));
        client.on('error', (err: Error) => logger.error('Redis: Connection error', { error: err.message }));
        client.on('close', () => logger.warn('Redis: Connection closed'));

        await client.connect();
        return client as unknown as RedisLike;
    } catch (error: unknown) {
        if (process.env.NODE_ENV === 'production') {
            // In production, a failed Redis connection must not silently degrade to the
            // in-memory fallback — token revocation/blacklist depend on a shared, durable store.
            throw error;
        }
        logger.warn('Redis: Failed to connect, using in-memory fallback', {
            error: error instanceof Error ? error.message : String(error),
        });
        return new InMemoryRedis();
    }
}

// Initialize Redis client
const initPromise = createRedisClient().then(client => {
    redisClient = client;
    return client;
});

export async function getRedis(): Promise<RedisLike> {
    if (redisClient) return redisClient;
    return initPromise;
}

export async function shutdownRedis(): Promise<void> {
    if (redisClient) {
        await redisClient.quit();
        logger.info('Redis: Disconnected');
    }
}

// Token blacklist operations
export async function blacklistTokenInRedis(token: string, ttlSeconds: number = 3600): Promise<void> {
    const redis = await getRedis();
    await redis.set(`blacklist:${token}`, '1', 'EX', ttlSeconds);
}

export async function isTokenBlacklistedInRedis(token: string): Promise<boolean> {
    const redis = await getRedis();
    const result = await redis.get(`blacklist:${token}`);
    return result !== null;
}

// Rate limiting operations
export async function incrementRateLimit(key: string, windowSeconds: number): Promise<number> {
    const redis = await getRedis();
    const count = await redis.incr(`ratelimit:${key}`);
    if (count === 1) {
        await redis.expire(`ratelimit:${key}`, windowSeconds);
    }
    return count;
}

// Cache operations
export async function getFromCache(key: string): Promise<string | null> {
    const redis = await getRedis();
    return redis.get(`cache:${key}`);
}

export async function setInCache(key: string, value: string, ttlSeconds: number = 300): Promise<void> {
    const redis = await getRedis();
    await redis.set(`cache:${key}`, value, 'EX', ttlSeconds);
}

export async function invalidateCachePattern(pattern: string): Promise<void> {
    const redis = await getRedis();
    const fullPattern = `cache:${pattern}`;

    // In-memory fallback uses keys() which is fine (no event loop blocking for Map)
    if (redis instanceof InMemoryRedis) {
        const keys = await redis.keys(fullPattern);
        if (keys.length > 0) {
            await redis.del(keys);
        }
        return;
    }

    // For real Redis: use SCAN to avoid blocking the event loop (I8 fix)
    // SCAN iterates in batches instead of loading all keys at once
    let cursor = '0';
    const keysToDelete: string[] = [];
    do {
        try {
            // ioredis scan returns [cursor, keys]
            const redisAny = redis as unknown as {
                scan(cursor: string, match: string, pattern: string, count: string, countVal: number):
                    Promise<[string, string[]]>;
            };
            const [nextCursor, keys] = await redisAny.scan(
                cursor, 'MATCH', fullPattern, 'COUNT', 100
            );
            cursor = nextCursor;
            keysToDelete.push(...keys);
        } catch {
            // Fallback: if SCAN is not available, use keys (e.g., during testing)
            const keys = await redis.keys(fullPattern);
            if (keys.length > 0) {
                await redis.del(keys);
            }
            return;
        }
    } while (cursor !== '0');

    if (keysToDelete.length > 0) {
        // Delete in batches of 100 to avoid huge DEL commands
        for (let i = 0; i < keysToDelete.length; i += 100) {
            const batch = keysToDelete.slice(i, i + 100);
            await redis.del(batch);
        }
    }
}

export { InMemoryRedis };
export type { RedisLike };
