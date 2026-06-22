import { Request, Response } from 'express';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now } from '../utils/helpers';
import logger from '../config/logger';

type WeightOption = { weight: string; price: number };
type SubscriptionItem = { productId: string; weight?: string; quantity?: number };

const ALLOWED_SUBSCRIPTION_FIELDS = ['type', 'items', 'deliveryAddress', 'deliverySlot', 'isActive'];

/**
 * @description Create a subscription (Weekly/Monthly veggie box)
 */
export const createSubscription = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { type, items, deliveryAddress, deliverySlot } = req.body;

        if (!type || !['weekly', 'monthly'].includes(type)) {
            sendError(res, 'type must be "weekly" or "monthly"', 400);
            return;
        }

        const id = generateId();
        const timestamp = now();

        // Calculate next delivery date
        const nextDelivery = new Date();
        if (type === 'weekly') {
            nextDelivery.setDate(nextDelivery.getDate() + 7);
        } else {
            nextDelivery.setMonth(nextDelivery.getMonth() + 1);
        }

        const subscription: Record<string, unknown> = {
            id,
            userId,
            type,
            items: items || [],
            deliveryAddress: deliveryAddress || {},
            deliverySlot: deliverySlot || 'morning',
            nextDelivery: nextDelivery.toISOString(),
            totalAmount: 0,
            isActive: true,
            createdAt: timestamp,
            updatedAt: timestamp,
        };

        // Validate and calculate total from items
        let total = 0;
        for (const item of (items as SubscriptionItem[] || [])) {
            if (!item.productId || typeof item.productId !== 'string') {
                sendError(res, 'Each item must have a valid productId', 400);
                return;
            }
            const productDoc = await db.collection(COLLECTIONS.PRODUCTS).doc(item.productId).get();
            if (!productDoc.exists) {
                sendError(res, `Product not found: ${item.productId}`, 404);
                return;
            }
            const product = productDoc.data()!;
            if (!product.isActive) {
                sendError(res, `Product is not available: ${product.name_en}`, 400);
                return;
            }
            const weightOption = product.weightOptions?.find((w: WeightOption) => w.weight === item.weight);
            total += (weightOption?.price || product.basePrice) * (item.quantity || 1);
        }
        subscription.totalAmount = total;

        await db.collection(COLLECTIONS.SUBSCRIPTIONS).doc(id).set(subscription);
        sendSuccess(res, subscription, 'Subscription created', 201);
    } catch (error: unknown) {
        logger.error('Subscription: Create subscription error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to create subscription', 500);
    }
};

/**
 * @description Get user subscriptions
 */
export const getSubscriptions = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const snapshot = await db.collection(COLLECTIONS.SUBSCRIPTIONS)
            .where('userId', '==', userId)
            .get();

        const subscriptions = snapshot.docs.map(doc => doc.data());
        sendSuccess(res, subscriptions, 'Subscriptions retrieved');
    } catch (error: unknown) {
        logger.error('Subscription: Get subscriptions error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get subscriptions', 500);
    }
};

/**
 * @description Update subscription (with ownership check)
 */
export const updateSubscription = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        const { id } = req.params;

        const doc = await db.collection(COLLECTIONS.SUBSCRIPTIONS).doc(id).get();
        if (!doc.exists) {
            sendError(res, 'Subscription not found', 404);
            return;
        }

        // Ownership check
        if (doc.data()!.userId !== userId && req.user?.role !== 'admin') {
            sendError(res, 'Access denied', 403);
            return;
        }

        const updates: Record<string, unknown> = { updatedAt: now() };
        for (const field of ALLOWED_SUBSCRIPTION_FIELDS) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length <= 1) {
            sendError(res, 'No valid fields to update', 400);
            return;
        }

        await db.collection(COLLECTIONS.SUBSCRIPTIONS).doc(id).update(updates);
        const updated = await db.collection(COLLECTIONS.SUBSCRIPTIONS).doc(id).get();

        sendSuccess(res, updated.data(), 'Subscription updated');
    } catch (error: unknown) {
        logger.error('Subscription: Update subscription error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to update subscription', 500);
    }
};

/**
 * @description Cancel subscription (with ownership check)
 */
export const cancelSubscription = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        const { id } = req.params;

        const doc = await db.collection(COLLECTIONS.SUBSCRIPTIONS).doc(id).get();
        if (!doc.exists) {
            sendError(res, 'Subscription not found', 404);
            return;
        }

        // Ownership check
        if (doc.data()!.userId !== userId && req.user?.role !== 'admin') {
            sendError(res, 'Access denied', 403);
            return;
        }

        await db.collection(COLLECTIONS.SUBSCRIPTIONS).doc(id).update({
            isActive: false,
            updatedAt: now(),
        });
        sendSuccess(res, null, 'Subscription cancelled');
    } catch (error: unknown) {
        logger.error('Subscription: Cancel subscription error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to cancel subscription', 500);
    }
};
