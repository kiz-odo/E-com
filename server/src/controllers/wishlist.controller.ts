import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { now } from '../utils/helpers';
import logger from '../config/logger';

/**
 * @description Get user wishlist
 */
export const getWishlist = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const doc = await db.collection(COLLECTIONS.WISHLISTS).doc(userId).get();

        if (!doc.exists) {
            sendSuccess(res, { userId, products: [] }, 'Wishlist is empty');
            return;
        }

        const wishlistData = doc.data()!;
        const productIds: string[] = wishlistData.productIds || [];

        // Batch-read product details instead of N+1 sequential reads
        const products: Record<string, unknown>[] = [];
        if (productIds.length > 0) {
            const productRefs = productIds.map(pid => db.collection(COLLECTIONS.PRODUCTS).doc(pid));
            const productDocs = await db.getAll(...productRefs);
            for (const productDoc of productDocs) {
                if (productDoc.exists) {
                    products.push({ id: productDoc.id, ...productDoc.data() });
                }
            }
        }

        sendSuccess(res, { userId, products }, 'Wishlist retrieved');
    } catch (error) {
        logger.error('Wishlist: Get wishlist error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get wishlist', 500);
    }
};

/**
 * @description Add product to wishlist
 */
export const addToWishlist = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { productId } = req.body;

        if (!productId) {
            sendError(res, 'productId is required', 400);
            return;
        }

        // Verify product exists
        const productDoc = await db.collection(COLLECTIONS.PRODUCTS).doc(productId).get();
        if (!productDoc.exists) {
            sendError(res, 'Product not found', 404);
            return;
        }

        // Atomic add using arrayUnion — no race condition
        await db.collection(COLLECTIONS.WISHLISTS).doc(userId).set({
            userId,
            productIds: admin.firestore.FieldValue.arrayUnion(productId),
            updatedAt: now(),
        }, { merge: true });

        sendSuccess(res, null, 'Added to wishlist', 201);
    } catch (error) {
        logger.error('Wishlist: Add to wishlist error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to add to wishlist', 500);
    }
};

/**
 * @description Remove product from wishlist
 */
export const removeFromWishlist = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { productId } = req.params;

        // Atomic remove using arrayRemove — no race condition
        await db.collection(COLLECTIONS.WISHLISTS).doc(userId).update({
            productIds: admin.firestore.FieldValue.arrayRemove(productId),
            updatedAt: now(),
        });

        sendSuccess(res, null, 'Removed from wishlist');
    } catch (error) {
        logger.error('Wishlist: Remove from wishlist error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to remove from wishlist', 500);
    }
};
