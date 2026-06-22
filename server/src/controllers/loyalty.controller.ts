import { Request, Response } from 'express';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import logger from '../config/logger';

/**
 * @description Get loyalty points balance
 */
export const getPoints = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const userDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();
        const points = userDoc.exists ? userDoc.data()!.loyaltyPoints || 0 : 0;

        // Get transaction history (use Firestore ordering + limit)
        const txSnapshot = await db.collection(COLLECTIONS.LOYALTY_TRANSACTIONS)
            .where('userId', '==', userId)
            .orderBy('createdAt', 'desc')
            .limit(20)
            .get();

        const transactions = txSnapshot.docs.map(doc => doc.data());

        sendSuccess(res, {
            currentPoints: points,
            monetaryValue: points, // 1 point = Rs. 1
            transactions,
        }, 'Loyalty points retrieved');
    } catch (error: unknown) {
        logger.error('Loyalty: Get loyalty points error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get loyalty points', 500);
    }
};

/**
 * @description Preview redemption (does not deduct — actual deduction happens at order time)
 */
export const redeemPoints = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { points } = req.body;

        if (!points || typeof points !== 'number' || points <= 0 || !Number.isInteger(points)) {
            sendError(res, 'points must be a positive integer', 400);
            return;
        }

        const userDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();
        if (!userDoc.exists) {
            sendError(res, 'User not found', 404);
            return;
        }

        const currentPoints = userDoc.data()!.loyaltyPoints || 0;
        if (points > currentPoints) {
            sendError(res, `Insufficient points. You have ${currentPoints} points.`, 400);
            return;
        }

        sendSuccess(res, {
            pointsToRedeem: points,
            discount: points, // 1 point = Rs. 1
            remainingPoints: currentPoints - points,
        }, 'Points redemption preview');
    } catch (error: unknown) {
        logger.error('Loyalty: Preview redeem points error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to redeem points', 500);
    }
};
