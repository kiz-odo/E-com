import { Request, Response } from 'express';
import { db } from '../config/firebase';
import { COLLECTIONS, FREE_DELIVERY_THRESHOLD, DELIVERY_FEE } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { now } from '../utils/helpers';
import logger from '../config/logger';

export const getDeliveryConfigHelper = async (): Promise<{ deliveryFee: number, freeDeliveryThreshold: number }> => {
    try {
        const doc = await db.collection(COLLECTIONS.SETTINGS).doc('delivery').get();
        if (doc.exists) {
            const data = doc.data()!;
            return {
                deliveryFee: typeof data.deliveryFee === 'number' ? data.deliveryFee : DELIVERY_FEE,
                freeDeliveryThreshold: typeof data.freeDeliveryThreshold === 'number' ? data.freeDeliveryThreshold : FREE_DELIVERY_THRESHOLD,
            };
        }
    } catch (e) {
        logger.error('Delivery: Get delivery config helper error', { error: e instanceof Error ? e.message : 'Unknown error' });
    }
    return { deliveryFee: DELIVERY_FEE, freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD };
};

/**
 * @description Validate if delivery area is covered
 */
export const validateDeliveryArea = async (req: Request, res: Response): Promise<void> => {
    try {
        const { postalCode, city } = req.body;

        if (!postalCode && !city) {
            sendError(res, 'postalCode or city is required', 400);
            return;
        }

        const snapshot = await db.collection(COLLECTIONS.DELIVERY_AREAS)
            .where('isActive', '==', true)
            .get();

        const areas = snapshot.docs.map(doc => doc.data());
        const isAvailable = areas.some((area: Record<string, unknown>) =>
            (area.postalCodes as string[] | undefined)?.includes(postalCode) ||
            (area.areaName as string)?.toLowerCase() === city?.toLowerCase()
        );

        sendSuccess(res, {
            isAvailable,
            message: isAvailable
                ? 'Delivery is available in your area!'
                : 'Sorry, we do not deliver to your area yet.',
        }, isAvailable ? 'Delivery available' : 'Delivery not available');
    } catch (error) {
        logger.error('Delivery: Validate delivery area error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to validate delivery area', 500);
    }
};

/**
 * @description Get available delivery slots
 */
export const getDeliverySlots = async (req: Request, res: Response): Promise<void> => {
    try {
        const { date } = req.query;

        // Generate slots for the next 7 days if no date specified
        const slots: Record<string, unknown>[] = [];
        const startDate = date ? new Date(date as string) : new Date();

        // Validate date if provided
        if (date && isNaN(startDate.getTime())) {
            sendError(res, 'Invalid date format', 400);
            return;
        }

        // Ensure start date is not in the past
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (startDate < today) {
            startDate.setTime(today.getTime());
        }

        const currentHour = new Date().getHours();
        const todayStr = new Date().toISOString().split('T')[0];

        for (let i = 0; i < 7; i++) {
            const slotDate = new Date(startDate);
            slotDate.setDate(slotDate.getDate() + i);
            const dateStr = slotDate.toISOString().split('T')[0];
            const isToday = dateStr === todayStr;

            // Exclude time slots that have already passed today
            slots.push(
                { date: dateStr, slot: 'morning', label: 'Morning (8AM - 12PM)', available: !(isToday && currentHour >= 12) },
                { date: dateStr, slot: 'afternoon', label: 'Afternoon (12PM - 4PM)', available: !(isToday && currentHour >= 16) },
                { date: dateStr, slot: 'evening', label: 'Evening (4PM - 8PM)', available: !(isToday && currentHour >= 20) },
            );
        }

        sendSuccess(res, slots, 'Delivery slots retrieved');
    } catch (error) {
        logger.error('Delivery: Get delivery slots error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get delivery slots', 500);
    }
};

/**
 * @description Get all delivery areas (Admin)
 */
export const getDeliveryAreas = async (_req: Request, res: Response): Promise<void> => {
    try {
        const snapshot = await db.collection(COLLECTIONS.DELIVERY_AREAS).get();
        const areas = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        sendSuccess(res, areas, 'Delivery areas retrieved');
    } catch (error) {
        logger.error('Delivery: Get delivery areas error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get delivery areas', 500);
    }
};

/**
 * @description Calculate delivery fee
 */
export const calculateDeliveryFee = async (req: Request, res: Response): Promise<void> => {
    try {
        const { subtotal } = req.body;

        if (typeof subtotal !== 'number' || subtotal < 0) {
            sendError(res, 'subtotal must be a non-negative number', 400);
            return;
        }

        const { deliveryFee, freeDeliveryThreshold } = await getDeliveryConfigHelper();
        const fee = subtotal >= freeDeliveryThreshold ? 0 : deliveryFee;

        sendSuccess(res, {
            deliveryFee: fee,
            freeDeliveryThreshold,
            message: fee === 0
                ? 'Free delivery!'
                : `Delivery fee: Rs. ${fee}. Add Rs. ${freeDeliveryThreshold - subtotal} more for free delivery.`,
        }, 'Delivery fee calculated');
    } catch (error) {
        logger.error('Delivery: Calculate delivery fee error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to calculate delivery fee', 500);
    }
};

/**
 * @description Get delivery settings
 */
export const getDeliverySettings = async (_req: Request, res: Response): Promise<void> => {
    try {
        const config = await getDeliveryConfigHelper();
        sendSuccess(res, config, 'Delivery settings retrieved');
    } catch (error) {
        logger.error('Delivery: Get delivery settings error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get delivery settings', 500);
    }
};

/**
 * @description Update delivery settings (Admin)
 */
export const updateDeliverySettings = async (req: Request, res: Response): Promise<void> => {
    try {
        const { deliveryFee, freeDeliveryThreshold } = req.body;

        if (typeof deliveryFee !== 'number' || typeof freeDeliveryThreshold !== 'number') {
            sendError(res, 'deliveryFee and freeDeliveryThreshold must be numbers', 400);
            return;
        }

        const updates = {
            deliveryFee,
            freeDeliveryThreshold,
            updatedAt: now(),
        };

        await db.collection(COLLECTIONS.SETTINGS).doc('delivery').set(updates, { merge: true });
        sendSuccess(res, updates, 'Delivery settings updated');
    } catch (error) {
        logger.error('Delivery: Update delivery settings error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to update delivery settings', 500);
    }
};
