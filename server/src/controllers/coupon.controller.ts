import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now } from '../utils/helpers';
import logger from '../config/logger';



// ─── Coupon Types ──────────────────────────────────────────────────────

interface Coupon {
    id: string;
    code: string;
    description_en: string;
    description_si: string;
    type: 'percentage' | 'fixed';
    value: number; // percentage (0-100) or fixed (LKR)
    minOrderAmount: number;
    maxDiscount: number | null; // cap for percentage coupons
    usageLimit: number; // total uses allowed, 0 = unlimited
    usedCount: number;
    perUserLimit: number; // uses per user, 0 = unlimited
    validFrom: string;
    validUntil: string;
    applicableCategories: string[]; // empty = all categories
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

// ─── Create Coupon (Admin) ──────────────────────────────────────────

export const createCoupon = async (req: Request, res: Response): Promise<void> => {
    try {
        const {
            code, description_en, description_si, type, value,
            minOrderAmount = 0, maxDiscount = null, usageLimit = 0,
            perUserLimit = 0, validFrom, validUntil, applicableCategories = [],
        } = req.body;

        // Check for duplicate code
        const existing = await db.collection(COLLECTIONS.COUPONS)
            .where('code', '==', code.toUpperCase())
            .limit(1)
            .get();

        if (!existing.empty) {
            sendError(res, 'Coupon code already exists', 409);
            return;
        }

        const id = generateId();
        const timestamp = now();

        const coupon: Coupon = {
            id,
            code: code.toUpperCase(),
            description_en,
            description_si,
            type,
            value,
            minOrderAmount,
            maxDiscount,
            usageLimit,
            usedCount: 0,
            perUserLimit,
            validFrom,
            validUntil,
            applicableCategories,
            isActive: true,
            createdAt: timestamp,
            updatedAt: timestamp,
        };

        await db.collection(COLLECTIONS.COUPONS).doc(id).set(coupon);
        logger.info('Coupon created', { couponId: id, code: coupon.code });
        sendSuccess(res, coupon, 'Coupon created', 201);
    } catch (error: unknown) {
        logger.error('Failed to create coupon', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to create coupon', 500);
    }
};

// ─── Validate & Apply Coupon ────────────────────────────────────────

export const validateCoupon = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        const { code, orderAmount, categoryIds = [] } = req.body;

        if (!code || !orderAmount) {
            sendError(res, 'code and orderAmount are required', 400);
            return;
        }

        const snapshot = await db.collection(COLLECTIONS.COUPONS)
            .where('code', '==', code.toUpperCase())
            .where('isActive', '==', true)
            .limit(1)
            .get();

        if (snapshot.empty) {
            sendError(res, 'Invalid or inactive coupon code', 404);
            return;
        }

        const coupon = snapshot.docs[0].data() as Coupon;
        const currentTime = new Date().toISOString();

        // Check validity period
        if (currentTime < coupon.validFrom || currentTime > coupon.validUntil) {
            sendError(res, 'Coupon has expired or is not yet valid', 400);
            return;
        }

        // Check minimum order amount
        if (orderAmount < coupon.minOrderAmount) {
            sendError(res, `Minimum order amount is LKR ${coupon.minOrderAmount}`, 400);
            return;
        }

        // Check usage limit
        if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
            sendError(res, 'Coupon usage limit reached', 400);
            return;
        }

        // Check per-user limit
        if (coupon.perUserLimit > 0 && userId) {
            const userUsage = await db.collection(COLLECTIONS.ORDERS)
                .where('userId', '==', userId)
                .where('couponCode', '==', coupon.code)
                .get();

            if (userUsage.size >= coupon.perUserLimit) {
                sendError(res, 'You have already used this coupon the maximum number of times', 400);
                return;
            }
        }

        // Check category applicability
        if (coupon.applicableCategories.length > 0 && categoryIds.length > 0) {
            const hasApplicable = categoryIds.some((c: string) =>
                coupon.applicableCategories.includes(c)
            );
            if (!hasApplicable) {
                sendError(res, 'Coupon is not applicable to items in your cart', 400);
                return;
            }
        }

        // Calculate discount
        let discount = 0;
        if (coupon.type === 'percentage') {
            discount = (orderAmount * coupon.value) / 100;
            if (coupon.maxDiscount && discount > coupon.maxDiscount) {
                discount = coupon.maxDiscount;
            }
        } else {
            discount = coupon.value;
        }

        // Discount shouldn't exceed order amount
        discount = Math.min(discount, orderAmount);

        sendSuccess(res, {
            valid: true,
            couponId: coupon.id,
            code: coupon.code,
            type: coupon.type,
            discount: Math.round(discount * 100) / 100,
            finalAmount: Math.round((orderAmount - discount) * 100) / 100,
            description_en: coupon.description_en,
            description_si: coupon.description_si,
        }, 'Coupon validated');
    } catch (error: unknown) {
        logger.error('Failed to validate coupon', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to validate coupon', 500);
    }
};

// ─── Get All Coupons (Admin) ────────────────────────────────────────

export const getCoupons = async (_req: Request, res: Response): Promise<void> => {
    try {
        const snapshot = await db.collection(COLLECTIONS.COUPONS)
            .orderBy('createdAt', 'desc')
            .get();

        const coupons = snapshot.docs.map(doc => doc.data());
        sendSuccess(res, coupons, 'Coupons retrieved');
    } catch (error: unknown) {
        sendError(res, 'Failed to get coupons', 500);
    }
};

// ─── Get Active Coupons (Customer) ──────────────────────────────────

export const getActiveCoupons = async (_req: Request, res: Response): Promise<void> => {
    try {
        const currentTime = new Date().toISOString();
        const snapshot = await db.collection(COLLECTIONS.COUPONS)
            .where('isActive', '==', true)
            .where('validUntil', '>=', currentTime)
            .get();

        const coupons = snapshot.docs
            .map(doc => doc.data())
            .filter(c => c.validFrom <= currentTime)
            .map(c => ({
                code: c.code,
                description_en: c.description_en,
                description_si: c.description_si,
                type: c.type,
                value: c.value,
                minOrderAmount: c.minOrderAmount,
                maxDiscount: c.maxDiscount,
                validUntil: c.validUntil,
            }));

        sendSuccess(res, coupons, 'Active coupons retrieved');
    } catch (error: unknown) {
        sendError(res, 'Failed to get active coupons', 500);
    }
};

// ─── Deactivate Coupon (Admin) ──────────────────────────────────────

export const deactivateCoupon = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        await db.collection(COLLECTIONS.COUPONS).doc(id).update({
            isActive: false,
            updatedAt: now(),
        });
        sendSuccess(res, null, 'Coupon deactivated');
    } catch (error: unknown) {
        sendError(res, 'Failed to deactivate coupon', 500);
    }
};

// ─── Increment coupon usage (called after order creation) ───────────

export async function incrementCouponUsage(couponCode: string): Promise<void> {
    const snapshot = await db.collection(COLLECTIONS.COUPONS)
        .where('code', '==', couponCode)
        .limit(1)
        .get();

    if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        await doc.ref.update({
            usedCount: admin.firestore.FieldValue.increment(1),
            updatedAt: now(),
        });
    }
}
