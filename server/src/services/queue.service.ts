import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import logger from '../config/logger';
import { getRedis } from '../config/redis';

/**
 * Job Queue Service.
 * Uses Redis-backed queues for async job processing.
 * Falls back to immediate execution if Redis unavailable.
 *
 * Queues: email, notification, stock-alert, cleanup
 */

interface Job {
    id: string;
    type: string;
    data: Record<string, unknown>;
    attempts: number;
    maxAttempts: number;
    createdAt: string;
    processAfter?: string;
}

const QUEUE_PREFIX = 'queue:';
const MAX_ATTEMPTS = 3;

/**
 * Add a job to a queue.
 */
export async function addJob(queue: string, type: string, data: Record<string, unknown>, delayMs: number = 0): Promise<string> {
    const jobId = `${queue}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
    const job: Job = {
        id: jobId,
        type,
        data,
        attempts: 0,
        maxAttempts: MAX_ATTEMPTS,
        createdAt: new Date().toISOString(),
        ...(delayMs > 0 && { processAfter: new Date(Date.now() + delayMs).toISOString() }),
    };

    try {
        const redis = await getRedis();
        await redis.set(
            `${QUEUE_PREFIX}${queue}:${jobId}`,
            JSON.stringify(job),
            'EX',
            86400, // 24hr TTL
        );
        logger.debug('Job added', { queue, type, jobId });
    } catch (error: unknown) {
        logger.warn('Queue: Failed to add job, executing immediately', {
            queue,
            type,
            error: error instanceof Error ? error.message : String(error),
        });
        await processJob(queue, job);
    }

    return jobId;
}

// Queue-specific helpers

export function addEmailJob(type: string, data: Record<string, unknown>): Promise<string> {
    return addJob('email', type, data);
}

export function addNotificationJob(data: Record<string, unknown>): Promise<string> {
    return addJob('notification', 'create', data);
}

export function addStockAlertJob(productId: string, currentStock: number): Promise<string> {
    return addJob('stock-alert', 'check', { productId, currentStock });
}

export function addCleanupJob(type: string): Promise<string> {
    return addJob('cleanup', type, {});
}

/**
 * Process a single job.
 */
async function processJob(queue: string, job: Job): Promise<void> {
    try {
        switch (queue) {
            case 'email':
                await processEmailJob(job);
                break;
            case 'notification':
                await processNotificationJob(job);
                break;
            case 'stock-alert':
                await processStockAlertJob(job);
                break;
            case 'cleanup':
                await processCleanupJob(job);
                break;
            default:
                logger.warn('Queue: Unknown queue', { queue });
        }
    } catch (error: unknown) {
        logger.error('Queue: Job processing failed', {
            queue,
            jobId: job.id,
            error: error instanceof Error ? error.message : String(error),
        });
        job.attempts++;
        if (job.attempts < job.maxAttempts) {
            const backoffMs = Math.pow(2, job.attempts) * 1000;
            await addJob(queue, job.type, job.data, backoffMs);
        }
    }
}

async function processEmailJob(job: Job): Promise<void> {
    const { sendEmail } = await import('./email.service');
    await sendEmail(job.data as unknown as Parameters<typeof sendEmail>[0]);
}

async function processNotificationJob(job: Job): Promise<void> {
    const { userId, title_en, title_si, message_en, message_si, type } = job.data as Record<string, string>;
    await db.collection(COLLECTIONS.NOTIFICATIONS).add({
        userId,
        type: type || 'general',
        title_en,
        title_si,
        message_en,
        message_si,
        read: false,
        createdAt: new Date().toISOString(),
    });
}

async function processStockAlertJob(job: Job): Promise<void> {
    const { productId, currentStock } = job.data as { productId: string; currentStock: number };
    const LOW_THRESHOLD = parseInt(process.env.LOW_STOCK_THRESHOLD || '10', 10);

    if (currentStock > LOW_THRESHOLD) return;

    const productDoc = await db.collection(COLLECTIONS.PRODUCTS).doc(productId).get();
    if (!productDoc.exists) return;

    const product = productDoc.data()!;

    // Create admin notification
    const adminsSnapshot = await db.collection(COLLECTIONS.USERS)
        .where('role', '==', 'admin')
        .get();

    for (const adminDoc of adminsSnapshot.docs) {
        await db.collection(COLLECTIONS.NOTIFICATIONS).add({
            userId: adminDoc.id,
            type: 'stock_alert',
            title_en: `Low Stock: ${product.name_en}`,
            title_si: `අඩු තොග: ${product.name_si}`,
            message_en: `${product.name_en} has only ${currentStock} units remaining.`,
            message_si: `${product.name_si} සතුව ඒකක ${currentStock}ක් පමණි.`,
            read: false,
            productId,
            createdAt: new Date().toISOString(),
        });
    }
}

async function processCleanupJob(job: Job): Promise<void> {
    switch (job.type) {
        case 'expired-carts': {
            const threshold = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
            const snapshot = await db.collection(COLLECTIONS.CARTS)
                .where('updatedAt', '<=', threshold)
                .get();
            const batch = db.batch();
            let count = 0;
            for (const doc of snapshot.docs) {
                const data = doc.data();
                if (!data.items || data.items.length === 0) {
                    batch.delete(doc.ref);
                    count++;
                }
            }
            if (count > 0) await batch.commit();
            logger.info('Cleanup: Removed expired carts', { count });
            break;
        }
        case 'old-notifications': {
            const threshold = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
            const snapshot = await db.collection(COLLECTIONS.NOTIFICATIONS)
                .where('read', '==', true)
                .where('createdAt', '<=', threshold)
                .get();
            const batch = db.batch();
            snapshot.docs.forEach(doc => batch.delete(doc.ref));
            if (!snapshot.empty) await batch.commit();
            logger.info('Cleanup: Removed old notifications', { count: snapshot.size });
            break;
        }
        default:
            logger.warn('Cleanup: Unknown cleanup type', { type: job.type });
    }
}

/**
 * Process pending jobs from all queues. Call periodically (e.g., every 30s).
 */
export async function processAllQueues(): Promise<void> {
    const queues = ['email', 'notification', 'stock-alert', 'cleanup'];
    const redis = await getRedis();

    for (const queue of queues) {
        try {
            const keys = await redis.keys(`${QUEUE_PREFIX}${queue}:*`);
            for (const key of keys) {
                const raw = await redis.get(key);
                if (!raw) continue;

                const job: Job = JSON.parse(raw);

                // Skip delayed jobs
                if (job.processAfter && new Date(job.processAfter) > new Date()) continue;

                // Remove from queue before processing
                await redis.del(key);
                await processJob(queue, job);
            }
        } catch (error: unknown) {
            logger.error('Queue: Processing error', {
                queue,
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }
}

/**
 * Get queue statistics.
 */
export async function getQueueStats(): Promise<Record<string, number>> {
    const redis = await getRedis();
    const queues = ['email', 'notification', 'stock-alert', 'cleanup'];
    const stats: Record<string, number> = {};

    for (const queue of queues) {
        const keys = await redis.keys(`${QUEUE_PREFIX}${queue}:*`);
        stats[queue] = keys.length;
    }

    return stats;
}

// Start queue processor interval (every 30 seconds)
let processorInterval: NodeJS.Timeout | null = null;

export function startQueueProcessor(): void {
    if (processorInterval) return;
    processorInterval = setInterval(processAllQueues, 30_000);
    logger.info('Queue processor started (30s interval)');
}

export function stopQueueProcessor(): void {
    if (processorInterval) {
        clearInterval(processorInterval);
        processorInterval = null;
        logger.info('Queue processor stopped');
    }
}
