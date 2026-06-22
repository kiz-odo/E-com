import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now, paginate } from '../utils/helpers';
import logger from '../config/logger';

/**
 * @description Create a product review
 */
export const createReview = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { productId, rating, comment } = req.body;

        if (typeof rating !== 'number' || rating < 1 || rating > 5) {
            sendError(res, 'Rating must be a number between 1 and 5', 400);
            return;
        }

        // Check if product exists
        const productDoc = await db.collection(COLLECTIONS.PRODUCTS).doc(productId).get();
        if (!productDoc.exists) {
            sendError(res, 'Product not found', 404);
            return;
        }

        // Check for existing review
        const existing = await db.collection(COLLECTIONS.REVIEWS)
            .where('userId', '==', userId)
            .where('productId', '==', productId)
            .get();

        if (!existing.empty) {
            sendError(res, 'You have already reviewed this product', 400);
            return;
        }

        const id = generateId();
        const timestamp = now();

        // Get user name
        const userDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();
        const userName = userDoc.exists ? userDoc.data()!.name : 'Anonymous';

        const review = {
            id,
            userId,
            userName,
            productId,
            productName_en: productDoc.data()!.name_en,
            rating: Math.min(5, Math.max(1, Math.round(rating))),
            comment: comment || '',
            status: 'pending',
            createdAt: timestamp,
            updatedAt: timestamp,
        };

        await db.collection(COLLECTIONS.REVIEWS).doc(id).set(review);
        sendSuccess(res, review, 'Review submitted successfully', 201);
    } catch (error) {
        logger.error('Review: Create review error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to create review', 500);
    }
};

/**
 * @description Get reviews for a product
 */
export const getProductReviews = async (req: Request, res: Response): Promise<void> => {
    try {
        const { productId } = req.params;
        const { page = '1', limit = '10' } = req.query;

        const snapshot = await db.collection(COLLECTIONS.REVIEWS)
            .where('productId', '==', productId)
            .where('status', '==', 'approved')
            .get();

        const reviews = snapshot.docs.map((doc: admin.firestore.QueryDocumentSnapshot) => doc.data());
        reviews.sort((a: Record<string, unknown>, b: Record<string, unknown>) =>
            new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime()
        );

        // Calculate average rating
        const avgRating = reviews.length > 0
            ? reviews.reduce((sum: number, r: Record<string, unknown>) => sum + (r.rating as number), 0) / reviews.length
            : 0;

        const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 10));
        const result = paginate(reviews, pageNum, limitNum);

        sendSuccess(res, {
            reviews: result.data,
            averageRating: Math.round(avgRating * 10) / 10,
            totalReviews: result.total,
        }, 'Reviews retrieved', 200, {
            page: pageNum,
            limit: limitNum,
            total: result.total,
            totalPages: result.totalPages,
        });
    } catch (error) {
        logger.error('Review: Get product reviews error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get reviews', 500);
    }
};

/**
 * @description Moderate a review (Admin)
 */
export const moderateReview = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { status } = req.body; // 'approved' or 'rejected'

        if (!['approved', 'rejected'].includes(status)) {
            sendError(res, 'Status must be approved or rejected', 400);
            return;
        }

        // Existence check
        const doc = await db.collection(COLLECTIONS.REVIEWS).doc(id).get();
        if (!doc.exists) {
            sendError(res, 'Review not found', 404);
            return;
        }

        await db.collection(COLLECTIONS.REVIEWS).doc(id).update({
            status,
            updatedAt: now(),
        });

        sendSuccess(res, null, `Review ${status}`);
    } catch (error) {
        logger.error('Review: Moderate review error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to moderate review', 500);
    }
};

/**
 * @description Get all reviews (Admin - for moderation)
 */
export const getAllReviews = async (req: Request, res: Response): Promise<void> => {
    try {
        const { status, page = '1', limit = '20' } = req.query;

        let query: admin.firestore.Query = db.collection(COLLECTIONS.REVIEWS);
        if (status) {
            query = query.where('status', '==', status);
        }

        const snapshot = await query.get();
        const reviews = snapshot.docs.map((doc: admin.firestore.QueryDocumentSnapshot) => doc.data());
        reviews.sort((a: Record<string, unknown>, b: Record<string, unknown>) =>
            new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime()
        );

        const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
        const result = paginate(reviews, pageNum, limitNum);

        sendSuccess(res, result.data, 'All reviews retrieved', 200, {
            page: pageNum,
            limit: limitNum,
            total: result.total,
            totalPages: result.totalPages,
        });
    } catch (error) {
        logger.error('Review: Get all reviews error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get reviews', 500);
    }
};
