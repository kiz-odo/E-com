import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import logger from '../config/logger';
import { now } from '../utils/helpers';

/**
 * Abandoned Cart Recovery Service.
 * Identifies carts that haven't been checked out within a time window
 * and triggers reminder notifications.
 *
 * Designed to be called by a cron job or Cloud Function scheduler.
 */

const ABANDONED_THRESHOLD_HOURS = 24; // Cart is "abandoned" after 24 hours of inactivity

interface AbandonedCartSummary {
    userId: string;
    cartId: string;
    itemCount: number;
    totalEstimate: number;
    lastUpdated: string;
    hoursSinceUpdate: number;
}

type CartLineItem = {
    price?: number;
    quantity?: number;
};

/**
 * Find carts that have been inactive for more than the threshold.
 */
export async function findAbandonedCarts(): Promise<AbandonedCartSummary[]> {
    const threshold = new Date(Date.now() - ABANDONED_THRESHOLD_HOURS * 60 * 60 * 1000).toISOString();

    const snapshot = await db.collection(COLLECTIONS.CARTS)
        .where('updatedAt', '<=', threshold)
        .get();

    const abandoned: AbandonedCartSummary[] = [];

    for (const doc of snapshot.docs) {
        const data = doc.data();
        const items = (data.items as CartLineItem[] | undefined) || [];

        if (items.length === 0) continue; // Skip empty carts

        const totalEstimate = items.reduce((sum: number, item) => {
            return sum + (item.price || 0) * (item.quantity || 1);
        }, 0);

        const lastUpdated = data.updatedAt || data.createdAt;
        const hoursSince = (Date.now() - new Date(lastUpdated).getTime()) / (1000 * 60 * 60);

        abandoned.push({
            userId: data.userId,
            cartId: doc.id,
            itemCount: items.length,
            totalEstimate,
            lastUpdated,
            hoursSinceUpdate: Math.round(hoursSince),
        });
    }

    logger.info('Abandoned carts scan completed', {
        total: abandoned.length,
        threshold: `${ABANDONED_THRESHOLD_HOURS}h`,
    });

    return abandoned;
}

/**
 * Send reminders for abandoned carts.
 * Creates notification documents that the notification system picks up.
 */
export async function sendAbandonedCartReminders(): Promise<number> {
    const abandonedCarts = await findAbandonedCarts();
    let sentCount = 0;

    for (const cart of abandonedCarts) {
        // Check if we already sent a reminder for this cart recently (within 48h)
        const recentReminder = await db.collection(COLLECTIONS.NOTIFICATIONS)
            .where('userId', '==', cart.userId)
            .where('type', '==', 'abandoned_cart')
            .where('createdAt', '>=', new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString())
            .limit(1)
            .get();

        if (!recentReminder.empty) continue; // Already reminded

        // Create notification
        const timestamp = now();
        await db.collection(COLLECTIONS.NOTIFICATIONS).add({
            userId: cart.userId,
            type: 'abandoned_cart',
            title_en: 'Don\'t forget your fresh vegetables! 🥬',
            title_si: 'ඔබේ නැවුම් එළවළු අමතක නොකරන්න! 🥬',
            message_en: `You have ${cart.itemCount} item(s) worth LKR ${cart.totalEstimate.toFixed(2)} in your cart. Complete your order for fresh delivery!`,
            message_si: `ඔබේ කරත්තයේ භාණ්ඩ ${cart.itemCount}ක් ඇත (LKR ${cart.totalEstimate.toFixed(2)}). නැවුම් බෙදාහැරීම සඳහා ඔබේ ඇණවුම සම්පූර්ණ කරන්න!`,
            read: false,
            cartId: cart.cartId,
            createdAt: timestamp,
        });

        sentCount++;
    }

    logger.info('Abandoned cart reminders sent', { count: sentCount });
    return sentCount;
}

/**
 * Get abandoned cart analytics for admin dashboard.
 */
export async function getAbandonedCartStats(): Promise<{
    totalAbandoned: number;
    totalEstimatedRevenue: number;
    avgItemCount: number;
    avgHoursSinceUpdate: number;
}> {
    const carts = await findAbandonedCarts();

    if (carts.length === 0) {
        return {
            totalAbandoned: 0,
            totalEstimatedRevenue: 0,
            avgItemCount: 0,
            avgHoursSinceUpdate: 0,
        };
    }

    const totalRevenue = carts.reduce((sum, c) => sum + c.totalEstimate, 0);
    const totalItems = carts.reduce((sum, c) => sum + c.itemCount, 0);
    const totalHours = carts.reduce((sum, c) => sum + c.hoursSinceUpdate, 0);

    return {
        totalAbandoned: carts.length,
        totalEstimatedRevenue: Math.round(totalRevenue * 100) / 100,
        avgItemCount: Math.round((totalItems / carts.length) * 10) / 10,
        avgHoursSinceUpdate: Math.round(totalHours / carts.length),
    };
}
