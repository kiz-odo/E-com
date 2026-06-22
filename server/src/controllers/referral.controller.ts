import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now } from '../utils/helpers';
import logger from '../config/logger';

/**
 * Referral System Controller.
 * Customers can refer friends and earn loyalty points.
 */

const REFERRAL_BONUS_POINTS = parseInt(process.env.REFERRAL_BONUS_POINTS || '500', 10);
const REFERRAL_DISCOUNT_PERCENT = parseInt(process.env.REFERRAL_DISCOUNT_PERCENT || '10', 10);
const COLLECTIONS_REFERRALS = COLLECTIONS.REFERRALS;

/**
 * Generate a unique referral code for the authenticated user.
 */
export const generateReferralCode = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) { sendError(res, 'Authentication required', 401); return; }

        // Check if user already has a referral code
        const existing = await db.collection(COLLECTIONS_REFERRALS)
            .where('referrerId', '==', userId)
            .where('type', '==', 'code')
            .limit(1)
            .get();

        if (!existing.empty) {
            sendSuccess(res, existing.docs[0].data(), 'Referral code already exists');
            return;
        }

        // Generate unique code
        const userDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();
        const userName = userDoc.exists ? (userDoc.data()!.name || 'User') : 'User';
        const code = `${userName.replace(/\s+/g, '').slice(0, 6).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

        const referralData = {
            id: generateId(),
            type: 'code',
            referrerId: userId,
            referrerName: userName,
            code,
            bonusPoints: REFERRAL_BONUS_POINTS,
            discountPercent: REFERRAL_DISCOUNT_PERCENT,
            usedCount: 0,
            maxUses: 50,
            isActive: true,
            createdAt: now(),
        };

        await db.collection(COLLECTIONS_REFERRALS).doc(referralData.id).set(referralData);
        logger.info('Referral code generated', { userId, code });

        sendSuccess(res, referralData, 'Referral code generated', 201);
    } catch (error: unknown) {
        logger.error('Failed to generate referral code', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to generate referral code', 500);
    }
};

/**
 * Get the authenticated user's referral info and stats.
 */
export const getReferralInfo = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) { sendError(res, 'Authentication required', 401); return; }

        // Get referral code
        const codeSnap = await db.collection(COLLECTIONS_REFERRALS)
            .where('referrerId', '==', userId)
            .where('type', '==', 'code')
            .limit(1)
            .get();

        // Get successful referrals
        const referralsSnap = await db.collection(COLLECTIONS_REFERRALS)
            .where('referrerId', '==', userId)
            .where('type', '==', 'redemption')
            .get();

        const code = codeSnap.empty ? null : codeSnap.docs[0].data();
        const referrals = referralsSnap.docs.map(doc => doc.data());
        const totalPointsEarned = referrals.reduce((sum, r) => sum + (r.bonusPointsAwarded || 0), 0);

        sendSuccess(res, {
            code: code?.code || null,
            bonusPointsPerReferral: REFERRAL_BONUS_POINTS,
            discountPercentForFriend: REFERRAL_DISCOUNT_PERCENT,
            totalReferrals: referrals.length,
            totalPointsEarned,
            referrals: referrals.map(r => ({
                friendName: r.friendName,
                date: r.createdAt,
                pointsEarned: r.bonusPointsAwarded,
            })),
        }, 'Referral info retrieved');
    } catch (error: unknown) {
        sendError(res, 'Failed to get referral info', 500);
    }
};

/**
 * Apply a referral code (used by new users during registration or first order).
 */
export const applyReferralCode = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) { sendError(res, 'Authentication required', 401); return; }

        const { code } = req.body;
        if (!code) { sendError(res, 'Referral code is required', 400); return; }

        // Check if user already used a referral code
        const alreadyUsed = await db.collection(COLLECTIONS_REFERRALS)
            .where('friendId', '==', userId)
            .where('type', '==', 'redemption')
            .limit(1)
            .get();

        if (!alreadyUsed.empty) {
            sendError(res, 'You have already used a referral code', 400);
            return;
        }

        // Find the referral code
        const codeSnap = await db.collection(COLLECTIONS_REFERRALS)
            .where('code', '==', code.toUpperCase())
            .where('type', '==', 'code')
            .where('isActive', '==', true)
            .limit(1)
            .get();

        if (codeSnap.empty) {
            sendError(res, 'Invalid or expired referral code', 404);
            return;
        }

        const referralCode = codeSnap.docs[0].data();

        // Can't use own code
        if (referralCode.referrerId === userId) {
            sendError(res, 'Cannot use your own referral code', 400);
            return;
        }

        // Check max uses
        if (referralCode.usedCount >= referralCode.maxUses) {
            sendError(res, 'This referral code has reached its usage limit', 400);
            return;
        }

        const timestamp = now();
        const userDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();
        const friendName = userDoc.exists ? (userDoc.data()!.name || 'New User') : 'New User';

        const batch = db.batch();

        // 1. Record the redemption
        const redemptionId = generateId();
        batch.set(db.collection(COLLECTIONS_REFERRALS).doc(redemptionId), {
            id: redemptionId,
            type: 'redemption',
            referrerId: referralCode.referrerId,
            friendId: userId,
            friendName,
            code: referralCode.code,
            bonusPointsAwarded: REFERRAL_BONUS_POINTS,
            createdAt: timestamp,
        });

        // 2. Award bonus points to referrer
        const referrerDoc = await db.collection(COLLECTIONS.USERS).doc(referralCode.referrerId).get();
        if (referrerDoc.exists) {
            batch.update(db.collection(COLLECTIONS.USERS).doc(referralCode.referrerId), {
                loyaltyPoints: admin.firestore.FieldValue.increment(REFERRAL_BONUS_POINTS),
            });

            // Record loyalty transaction
            const txId = generateId();
            batch.set(db.collection(COLLECTIONS.LOYALTY_TRANSACTIONS).doc(txId), {
                id: txId,
                userId: referralCode.referrerId,
                points: REFERRAL_BONUS_POINTS,
                type: 'referral_bonus',
                description: `Referral bonus: ${friendName} joined`,
                createdAt: timestamp,
            });
        }

        // 3. Award bonus points to the new user (referee)
        batch.update(db.collection(COLLECTIONS.USERS).doc(userId), {
            loyaltyPoints: admin.firestore.FieldValue.increment(REFERRAL_BONUS_POINTS),
        });

        const refereeTxId = generateId();
        batch.set(db.collection(COLLECTIONS.LOYALTY_TRANSACTIONS).doc(refereeTxId), {
            id: refereeTxId,
            userId: userId,
            points: REFERRAL_BONUS_POINTS,
            type: 'referral_bonus_received',
            description: `Used referral code: ${code.toUpperCase()}`,
            createdAt: timestamp,
        });

        // 4. Increment used count on referral code
        batch.update(codeSnap.docs[0].ref, {
            usedCount: referralCode.usedCount + 1,
        });

        await batch.commit();

        logger.info('Referral code applied', { userId, code, referrerId: referralCode.referrerId });

        sendSuccess(res, {
            message: 'Referral code applied successfully!',
            bonusPoints: REFERRAL_BONUS_POINTS,
        }, 'Referral code applied', 201);
    } catch (error: unknown) {
        logger.error('Failed to apply referral code', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to apply referral code', 500);
    }
};

/**
 * Get referral leaderboard (Admin).
 */
export const getReferralLeaderboard = async (_req: Request, res: Response): Promise<void> => {
    try {
        const snapshot = await db.collection(COLLECTIONS_REFERRALS)
            .where('type', '==', 'redemption')
            .get();

        const referrerStats: Record<string, { name: string; count: number; points: number }> = {};
        for (const doc of snapshot.docs) {
            const data = doc.data();
            if (!referrerStats[data.referrerId]) {
                referrerStats[data.referrerId] = { name: 'Unknown', count: 0, points: 0 };
            }
            referrerStats[data.referrerId].count++;
            referrerStats[data.referrerId].points += data.bonusPointsAwarded || 0;
        }

        // Batch-read all referrer names in a single call
        const userIds = Object.keys(referrerStats);
        if (userIds.length > 0) {
            const userRefs = userIds.map(uid => db.collection(COLLECTIONS.USERS).doc(uid));
            const userDocs = await db.getAll(...userRefs);
            userDocs.forEach((userDoc) => {
                if (userDoc.exists) {
                    const uid = userDoc.id;
                    referrerStats[uid].name = userDoc.data()!.name || 'Unknown';
                }
            });
        }

        const leaderboard = Object.entries(referrerStats)
            .map(([userId, stats]) => ({ userId, ...stats }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 20);

        sendSuccess(res, leaderboard, 'Referral leaderboard retrieved');
    } catch (error: unknown) {
        sendError(res, 'Failed to get leaderboard', 500);
    }
};
