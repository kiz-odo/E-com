import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { now } from '../utils/helpers';
import { normalizeProductWeightOptions } from '../utils/productWeights';
import logger from '../config/logger';

/**
 * @description Get cart for current user
 */
export const getCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const doc = await db.collection(COLLECTIONS.CARTS).doc(userId).get();

        if (!doc.exists) {
            sendSuccess(res, { userId, items: [], totalAmount: 0 }, 'Cart is empty');
            return;
        }

        sendSuccess(res, doc.data(), 'Cart retrieved');
    } catch (error) {
        logger.error('Cart: Get cart error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get cart', 500);
    }
};

/**
 * @description Add item to cart (persistent, atomic via Firestore transaction)
 */
export const addToCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { productId, quantity, weight } = req.body;

        if (!productId || typeof productId !== 'string') {
            sendError(res, 'productId is required', 400);
            return;
        }

        if (typeof quantity !== 'number' || quantity <= 0 || !Number.isInteger(quantity)) {
            sendError(res, 'Quantity must be a positive integer', 400);
            return;
        }

        // Get the product details (outside transaction — read-only, doesn't need atomicity)
        const productDoc = await db.collection(COLLECTIONS.PRODUCTS).doc(productId).get();
        if (!productDoc.exists) {
            sendError(res, 'Product not found', 404);
            return;
        }

        const product = productDoc.data()!;

        if (!product.isActive) {
            sendError(res, 'Product is no longer available', 400);
            return;
        }

        if (product.stock < quantity) {
            sendError(res, `Insufficient stock. Available: ${product.stock}`, 400);
            return;
        }

        // Normalize weight options so standard non-leafy sizes always resolve consistently.
        const normalizedWeightOptions = normalizeProductWeightOptions({
            categoryId: product.categoryId,
            basePrice: product.basePrice,
            weightOptions: product.weightOptions,
        });

        // Find price for selected weight
        const weightOption = normalizedWeightOptions.find((w) => w.weight === weight);
        const unitPrice = weightOption ? weightOption.price : product.basePrice;

        const cartItem = {
            productId,
            productName_en: product.name_en,
            productName_si: product.name_si,
            quantity,
            weight,
            unitPrice,
            totalPrice: unitPrice * quantity,
            image: product.images?.[0] || '',
        };

        // Atomic transaction: read → merge → write
        const cart = await db.runTransaction(async (transaction: admin.firestore.Transaction) => {
            const cartRef = db.collection(COLLECTIONS.CARTS).doc(userId);
            const cartDoc = await transaction.get(cartRef);
            let items: Record<string, unknown>[] = [];

            if (cartDoc.exists) {
                items = cartDoc.data()!.items || [];
                // Check if item already exists with same weight
                const existingIndex = items.findIndex(
                    (i: Record<string, unknown>) => i.productId === productId && i.weight === weight
                );

                if (existingIndex >= 0) {
                    (items[existingIndex] as Record<string, number>).quantity += quantity;
                    (items[existingIndex] as Record<string, number>).totalPrice =
                        (items[existingIndex] as Record<string, number>).unitPrice *
                        (items[existingIndex] as Record<string, number>).quantity;
                } else {
                    items.push(cartItem);
                }
            } else {
                items = [cartItem];
            }

            const totalAmount = items.reduce((sum: number, item: Record<string, unknown>) => sum + (item.totalPrice as number), 0);

            const cartData = {
                userId,
                items,
                totalAmount,
                updatedAt: now(),
            };

            transaction.set(cartRef, cartData);
            return cartData;
        });

        sendSuccess(res, cart, 'Item added to cart');
    } catch (error) {
        logger.error('Cart: Add to cart error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to add to cart', 500);
    }
};

/**
 * @description Update cart item quantity (atomic via Firestore transaction)
 */
export const updateCartItem = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { productId, quantity, weight } = req.body;

        if (typeof quantity !== 'number' || !Number.isInteger(quantity)) {
            sendError(res, 'Quantity must be an integer', 400);
            return;
        }

        const cart = await db.runTransaction(async (transaction: admin.firestore.Transaction) => {
            const cartRef = db.collection(COLLECTIONS.CARTS).doc(userId);
            const cartDoc = await transaction.get(cartRef);

            if (!cartDoc.exists) {
                throw new Error('Cart not found');
            }

            const items: Record<string, unknown>[] = cartDoc.data()!.items || [];
            const itemIndex = items.findIndex(
                (i: Record<string, unknown>) => i.productId === productId && i.weight === weight
            );

            if (itemIndex < 0) {
                throw new Error('Item not found in cart');
            }

            if (quantity <= 0) {
                items.splice(itemIndex, 1);
            } else {
                (items[itemIndex] as Record<string, number>).quantity = quantity;
                (items[itemIndex] as Record<string, number>).totalPrice =
                    (items[itemIndex] as Record<string, number>).unitPrice * quantity;
            }

            const totalAmount = items.reduce((sum: number, item: Record<string, unknown>) => sum + (item.totalPrice as number), 0);

            const cartData = {
                userId,
                items,
                totalAmount,
                updatedAt: now(),
            };

            transaction.set(cartRef, cartData);
            return cartData;
        });

        sendSuccess(res, cart, 'Cart updated');
    } catch (error: unknown) {
        logger.error('Cart: Update cart item error', { error: error instanceof Error ? error.message : 'Unknown error' });
        const message = error instanceof Error ? error.message : 'Failed to update cart';
        if (message === 'Cart not found' || message === 'Item not found in cart') {
            sendError(res, message, 404);
            return;
        }
        sendError(res, 'Failed to update cart', 500);
    }
};

/**
 * @description Remove item from cart (atomic via Firestore transaction)
 */
export const removeFromCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { productId, weight } = req.params;

        const cart = await db.runTransaction(async (transaction: admin.firestore.Transaction) => {
            const cartRef = db.collection(COLLECTIONS.CARTS).doc(userId);
            const cartDoc = await transaction.get(cartRef);

            if (!cartDoc.exists) {
                throw new Error('Cart not found');
            }

            const items = (cartDoc.data()!.items || []).filter(
                (i: Record<string, unknown>) => !(i.productId === productId && i.weight === weight)
            );

            const totalAmount = items.reduce((sum: number, item: Record<string, unknown>) => sum + (item.totalPrice as number), 0);

            const cartData = {
                userId,
                items,
                totalAmount,
                updatedAt: now(),
            };

            transaction.set(cartRef, cartData);
            return cartData;
        });

        sendSuccess(res, cart, 'Item removed from cart');
    } catch (error: unknown) {
        logger.error('Cart: Remove from cart error', { error: error instanceof Error ? error.message : 'Unknown error' });
        const message = error instanceof Error ? error.message : 'Failed to remove item';
        if (message === 'Cart not found') {
            sendError(res, message, 404);
            return;
        }
        sendError(res, 'Failed to remove item', 500);
    }
};

/**
 * @description Clear entire cart
 */
export const clearCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        await db.collection(COLLECTIONS.CARTS).doc(userId).delete();
        sendSuccess(res, { userId, items: [], totalAmount: 0 }, 'Cart cleared');
    } catch (error) {
        logger.error('Cart: Clear cart error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to clear cart', 500);
    }
};
