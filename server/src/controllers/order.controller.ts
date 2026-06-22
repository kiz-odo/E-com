import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import {
    COLLECTIONS,
    MIN_ORDER_AMOUNT,
    ORDER_STATUS_FLOW,
    PAYMENT_METHOD,
} from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now, calculateLoyaltyPoints } from '../utils/helpers';
import { AppError } from '../middleware/errorHandler';
import type { OrderItem, WeightOption } from '../types';
import { normalizeProductWeightOptions } from '../utils/productWeights';
import { getDeliveryConfigHelper } from './delivery.controller';
import logger from '../config/logger';

/**
 * @description Create a new order
 * - Validates stock availability
 * - Decrements stock atomically
 * - Handles loyalty points in a single transaction
 */
export const createOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const {
            items,
            deliverySlot,
            deliveryAddress,
            paymentMethod,
            loyaltyPointsToUse = 0,
            couponCode,
            notes,
        } = req.body;

        if (!items || !Array.isArray(items) || items.length === 0) {
            sendError(res, 'Order must contain at least one item', 400);
            return;
        }

        if (!deliverySlot || !deliveryAddress || !paymentMethod) {
            sendError(res, 'deliverySlot, deliveryAddress, and paymentMethod are required', 400);
            return;
        }

        // Validate deliverySlot fields
        if (!deliverySlot.date || !deliverySlot.slot) {
            sendError(res, 'deliverySlot must include date and slot', 400);
            return;
        }
        const validSlots = ['morning', 'afternoon', 'evening'];
        if (!validSlots.includes(deliverySlot.slot)) {
            sendError(res, `deliverySlot.slot must be one of: ${validSlots.join(', ')}`, 400);
            return;
        }

        // Validate deliveryAddress fields
        if (!deliveryAddress.addressLine1 || !deliveryAddress.city || !deliveryAddress.contactPhone) {
            sendError(res, 'deliveryAddress must include addressLine1, city, and contactPhone', 400);
            return;
        }

        // Validate payment method
        const validPaymentMethods = Object.values(PAYMENT_METHOD);
        if (!validPaymentMethods.includes(paymentMethod)) {
            sendError(res, `paymentMethod must be one of: ${validPaymentMethods.join(', ')}`, 400);
            return;
        }

        // --- Run everything inside a Firestore transaction ---
        const orderId = generateId();
        const timestamp = now();

        const order = await db.runTransaction(async (transaction: admin.firestore.Transaction) => {
            // 1. Read user
            const userRef = db.collection(COLLECTIONS.USERS).doc(userId);
            const userDoc = await transaction.get(userRef);
            const userData = userDoc.exists
                ? userDoc.data()!
                : { name: 'Guest', phone: '', loyaltyPoints: 0 };

            // 2. Read all products and validate stock
            const orderItems: OrderItem[] = [];
            let subtotal = 0;
            const productRefs: { ref: admin.firestore.DocumentReference; doc: admin.firestore.DocumentSnapshot; quantityNeeded: number }[] = [];

            for (const item of items) {
                if (!item.productId || !item.quantity || item.quantity <= 0) {
                    throw new AppError(`Invalid item: productId and positive quantity are required`, 400);
                }

                const productRef = db.collection(COLLECTIONS.PRODUCTS).doc(item.productId);
                const productDoc = await transaction.get(productRef);

                if (!productDoc.exists) {
                    throw new AppError(`Product ${item.productId} not found`, 404);
                }

                const product = productDoc.data()!;

                if (!product.isActive) {
                    throw new AppError(`Product "${product.name_en}" is no longer available`, 404);
                }

                if (product.stock < item.quantity) {
                    throw new AppError(`Insufficient stock for "${product.name_en}". Available: ${product.stock}, Requested: ${item.quantity}`, 400);
                }

                // Use the same normalized weight options the storefront displays, so the
                // price charged always matches the price the customer saw (synthesized
                // standard sub-kg prices included for products that don't store them).
                const normalizedWeightOptions = normalizeProductWeightOptions({
                    categoryId: product.categoryId,
                    basePrice: product.basePrice,
                    weightOptions: product.weightOptions,
                });
                const weightOption = normalizedWeightOptions.find((w: WeightOption) => w.weight === item.weight);
                const unitPrice = weightOption ? weightOption.price : product.basePrice;
                const totalPrice = unitPrice * item.quantity;

                orderItems.push({
                    productId: item.productId,
                    productName_en: product.name_en,
                    productName_si: product.name_si,
                    quantity: item.quantity,
                    weight: item.weight || '1kg',
                    unitPrice,
                    totalPrice,
                    image: product.images?.[0] || '',
                });

                subtotal += totalPrice;
                productRefs.push({ ref: productRef, doc: productDoc, quantityNeeded: item.quantity });
            }

            // 3. Validate minimum order
            if (subtotal < MIN_ORDER_AMOUNT) {
                throw new AppError(`Minimum order amount is Rs. ${MIN_ORDER_AMOUNT}. Current: Rs. ${subtotal}`, 400);
            }

            // 4. Calculate loyalty discount
            const availablePoints = userData.loyaltyPoints || 0;
            const pointsToUse = Math.min(
                Math.max(0, Math.floor(loyaltyPointsToUse)),
                availablePoints,
                subtotal, // can't discount more than the subtotal
            );
            const loyaltyDiscount = pointsToUse;

            // 4b. Validate and apply coupon (if provided)
            let couponDiscount = 0;
            let appliedCouponCode = '';
            let couponDocRef: admin.firestore.DocumentReference | null = null;
            let couponUsedCount = 0;

            if (couponCode && typeof couponCode === 'string') {
                // KNOWN TRADE-OFF: Firestore transactions cannot execute queries —
                // only document reads by reference. So the coupon lookup by `code`
                // runs OUTSIDE the transaction. Between this lookup and the
                // transactional re-read (below), the coupon could theoretically be
                // deactivated or deleted, creating a brief race window. The re-read
                // inside the transaction (couponDocRef.get()) catches stale state
                // before any write occurs, making this an accepted architectural
                // trade-off for Firestore's consistency model.
                const couponLookup = await db.collection(COLLECTIONS.COUPONS)
                    .where('code', '==', couponCode.toUpperCase())
                    .where('isActive', '==', true)
                    .limit(1)
                    .get();

                if (!couponLookup.empty) {
                    const couponRef = couponLookup.docs[0].ref;

                    // Step 2: Re-read the coupon INSIDE the transaction for atomicity
                    const couponDocSnap = await transaction.get(couponRef);
                    if (couponDocSnap.exists) {
                        const coupon = couponDocSnap.data()!;
                        const currentTime = new Date().toISOString();

                        // Check per-user usage (I3 fix)
                        const userUsages = coupon.userUsages || {};
                        const userUsageCount = userUsages[userId] || 0;
                        const perUserLimit = coupon.perUserLimit || 1; // Default: 1 use per user

                        const isValid = currentTime >= coupon.validFrom
                            && currentTime <= coupon.validUntil
                            && subtotal >= (coupon.minOrderAmount || 0)
                            && (coupon.usageLimit === 0 || coupon.usedCount < coupon.usageLimit)
                            && userUsageCount < perUserLimit;

                        if (isValid) {
                            if (coupon.type === 'percentage') {
                                couponDiscount = (subtotal * coupon.value) / 100;
                                if (coupon.maxDiscount && couponDiscount > coupon.maxDiscount) {
                                    couponDiscount = coupon.maxDiscount;
                                }
                            } else {
                                couponDiscount = coupon.value;
                            }
                            couponDiscount = Math.min(couponDiscount, subtotal);
                            appliedCouponCode = coupon.code;
                            couponDocRef = couponRef;
                            couponUsedCount = coupon.usedCount || 0;
                        }
                    }
                }
            }

            const { deliveryFee: currentFee, freeDeliveryThreshold } = await getDeliveryConfigHelper();
            const deliveryFee = subtotal >= freeDeliveryThreshold ? 0 : currentFee;
            const totalAmount = Math.max(0, subtotal + deliveryFee - loyaltyDiscount - couponDiscount);

            // 5. Decrement product stock
            for (const { ref, doc, quantityNeeded } of productRefs) {
                const currentStock = doc.data()!.stock;
                transaction.update(ref, { stock: currentStock - quantityNeeded, updatedAt: timestamp });
            }

            // 5b. Increment coupon usage atomically (global + per-user)
            if (couponDocRef) {
                transaction.update(couponDocRef, {
                    usedCount: couponUsedCount + 1,
                    [`userUsages.${userId}`]: admin.firestore.FieldValue.increment(1),
                    updatedAt: timestamp,
                });
            }

            // 6. Update loyalty points atomically (deduct used + add earned)
            const earnedPoints = calculateLoyaltyPoints(totalAmount);
            const newPointsBalance = availablePoints - pointsToUse + earnedPoints;

            if (userDoc.exists) {
                transaction.update(userRef, { loyaltyPoints: newPointsBalance });
            }

            // 7. Record loyalty transactions
            if (pointsToUse > 0) {
                const redeemTxId = generateId();
                transaction.set(db.collection(COLLECTIONS.LOYALTY_TRANSACTIONS).doc(redeemTxId), {
                    id: redeemTxId,
                    userId,
                    points: -pointsToUse,
                    type: 'redeemed',
                    orderId,
                    createdAt: timestamp,
                });
            }

            if (earnedPoints > 0) {
                const earnTxId = generateId();
                transaction.set(db.collection(COLLECTIONS.LOYALTY_TRANSACTIONS).doc(earnTxId), {
                    id: earnTxId,
                    userId,
                    points: earnedPoints,
                    type: 'earned',
                    orderId,
                    createdAt: timestamp,
                });
            }

            // 8. Build and write order
            const orderData = {
                id: orderId,
                userId,
                userName: userData.name,
                userPhone: userData.phone || deliveryAddress.contactPhone,
                items: orderItems,
                subtotal,
                deliveryFee,
                discount: couponDiscount,
                couponCode: appliedCouponCode,
                couponDiscount,
                loyaltyPointsUsed: pointsToUse,
                loyaltyPointsDiscount: loyaltyDiscount,
                loyaltyPointsEarned: earnedPoints,
                totalAmount,
                status: 'pending',
                deliverySlot,
                deliveryAddress,
                paymentMethod,
                paymentStatus: 'pending',
                notes: notes || '',
                createdAt: timestamp,
                updatedAt: timestamp,
            };

            transaction.set(db.collection(COLLECTIONS.ORDERS).doc(orderId), orderData);

            // 9. Clear cart
            transaction.delete(db.collection(COLLECTIONS.CARTS).doc(userId));

            return orderData;
        });

        sendSuccess(res, order, 'Order placed successfully', 201);
    } catch (error: unknown) {
        logger.error('Order: Create order error', { error: error instanceof Error ? error.message : 'Unknown error' });
        const message = (error instanceof Error ? error.message : 'Unknown error') || 'Failed to create order';
        const statusCode = error instanceof AppError ? error.statusCode : 500;
        sendError(res, message, statusCode);
    }
};

/**
 * @description Get order by ID (with ownership check)
 */
export const getOrderById = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        const userRole = req.user?.role;
        const { id } = req.params;

        const doc = await db.collection(COLLECTIONS.ORDERS).doc(id).get();

        if (!doc.exists) {
            sendError(res, 'Order not found', 404);
            return;
        }

        const orderData = doc.data()!;

        // Only the owning user, admin, or assigned driver can view an order
        if (userRole !== 'admin' && orderData.userId !== userId && orderData.driverId !== userId) {
            sendError(res, 'Access denied', 403);
            return;
        }

        sendSuccess(res, orderData, 'Order retrieved');
    } catch (error: unknown) {
        logger.error('Order: Get order by ID error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get order', 500);
    }
};

/**
 * @description Get order history for current user
 */
export const getOrderHistory = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { page = '1', limit = '10', lastDocId } = req.query;
        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = Math.min(parseInt(limit as string, 10) || 10, 100);

        // Get total count for pagination metadata
        const countSnapshot = await db.collection(COLLECTIONS.ORDERS)
            .where('userId', '==', userId)
            .count()
            .get();
        const total = countSnapshot.data().count;

        let query = db.collection(COLLECTIONS.ORDERS)
            .where('userId', '==', userId)
            .orderBy('createdAt', 'desc');

        if (lastDocId) {
            const lastDoc = await db.collection(COLLECTIONS.ORDERS).doc(lastDocId as string).get();
            if (lastDoc.exists) {
                query = query.startAfter(lastDoc);
            }
        } else if (pageNum > 1) {
            // Page-number navigation without a cursor: offset so ?page=N returns the Nth page.
            query = query.offset((pageNum - 1) * limitNum);
        }

        const snapshot = await query.limit(limitNum).get();

        const orders = snapshot.docs.map(doc => doc.data());
        const nextCursor = snapshot.docs.length === limitNum
            ? snapshot.docs[snapshot.docs.length - 1].id
            : null;

        sendSuccess(res, orders, 'Order history retrieved', 200, {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
            nextCursor,
        });
    } catch (error: unknown) {
        logger.error('Order: Get my orders history error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get order history', 500);
    }
};

/**
 * @description Update order status (Admin) — enforces valid status transitions
 */
export const updateOrderStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { status, driverId } = req.body;

        if (!status) {
            sendError(res, 'Status is required', 400);
            return;
        }

        const updatedOrder = await db.runTransaction(async (transaction: admin.firestore.Transaction) => {
            const orderRef = db.collection(COLLECTIONS.ORDERS).doc(id);
            const doc = await transaction.get(orderRef);

            if (!doc.exists) {
                throw new AppError('Order not found', 404);
            }

            const orderData = doc.data()!;
            const currentStatus = orderData.status;

            // Validate status transition
            const allowedNext = ORDER_STATUS_FLOW[currentStatus];
            if (!allowedNext || !allowedNext.includes(status)) {
                throw new AppError(`Cannot transition from "${currentStatus}" to "${status}". Allowed: ${allowedNext?.join(', ') || 'none'}`, 400);
            }

            const updates: admin.firestore.UpdateData<admin.firestore.DocumentData> = {
                status,
                updatedAt: now(),
            };

            if (driverId) {
                updates.driverId = driverId;
            }

            // If delivered, complete COD payment
            if (status === 'delivered' && orderData.paymentMethod === 'cod') {
                updates.paymentStatus = 'completed';
            }

            transaction.update(orderRef, updates);
            return { ...orderData, ...updates };
        });

        sendSuccess(res, updatedOrder, 'Order status updated');
    } catch (error: unknown) {
        logger.error('Order: Update order status error', { error: error instanceof Error ? error.message : 'Unknown error' });
        const message = (error instanceof Error ? error.message : 'Unknown error') || 'Failed to update order status';
        const statusCode = error instanceof AppError ? error.statusCode : 500;
        sendError(res, message, statusCode);
    }
};

/**
 * @description Get all orders (Admin)
 */
export const getAllOrders = async (req: Request, res: Response): Promise<void> => {
    try {
        const { page = '1', limit = '20', status, lastDocId } = req.query;
        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = Math.min(parseInt(limit as string, 10) || 20, 100);

        let baseQuery: admin.firestore.Query = db.collection(COLLECTIONS.ORDERS);
        if (status) {
            baseQuery = baseQuery.where('status', '==', status);
        }

        // Get total count for pagination metadata
        const countSnapshot = await baseQuery.count().get();
        const total = countSnapshot.data().count;

        let query = baseQuery.orderBy('createdAt', 'desc');

        if (lastDocId) {
            const lastDoc = await db.collection(COLLECTIONS.ORDERS).doc(lastDocId as string).get();
            if (lastDoc.exists) {
                query = query.startAfter(lastDoc);
            }
        } else if (pageNum > 1) {
            // Page-number navigation without a cursor: offset so ?page=N returns the Nth page.
            query = query.offset((pageNum - 1) * limitNum);
        }

        const snapshot = await query.limit(limitNum).get();

        const orders = snapshot.docs.map(doc => doc.data());
        const nextCursor = snapshot.docs.length === limitNum
            ? snapshot.docs[snapshot.docs.length - 1].id
            : null;

        sendSuccess(res, orders, 'All orders retrieved', 200, {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
            nextCursor,
        });
    } catch (error: unknown) {
        logger.error('Order: Get all orders error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get orders', 500);
    }
};

/**
 * @description Cancel an order.
 * Restores stock and refunds loyalty points atomically.
 */
export const cancelOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        const userRole = req.user?.role;
        const { id } = req.params;

        const doc = await db.collection(COLLECTIONS.ORDERS).doc(id).get();

        if (!doc.exists) {
            sendError(res, 'Order not found', 404);
            return;
        }

        const order = doc.data()!;

        // Only the owning user or admin can cancel
        if (userRole !== 'admin' && order.userId !== userId) {
            sendError(res, 'Access denied', 403);
            return;
        }

        const allowedNext = ORDER_STATUS_FLOW[order.status];
        if (!allowedNext || !allowedNext.includes('cancelled')) {
            sendError(res, `Cannot cancel order in "${order.status}" status`, 400);
            return;
        }

        const timestamp = now();

        await db.runTransaction(async (transaction: admin.firestore.Transaction) => {
            // Re-read order inside transaction for consistency
            const orderRef = db.collection(COLLECTIONS.ORDERS).doc(id);
            const orderDocInTx = await transaction.get(orderRef);
            if (!orderDocInTx.exists) throw new AppError('Order not found', 404);
            const order = orderDocInTx.data()!;

            // Re-validate status inside transaction
            const allowedInTx = ORDER_STATUS_FLOW[order.status];
            if (!allowedInTx || !allowedInTx.includes('cancelled')) {
                throw new AppError(`Cannot cancel order in "${order.status}" status`, 400);
            }

            // 1. Restore product stock
            for (const item of order.items || []) {
                const productRef = db.collection(COLLECTIONS.PRODUCTS).doc(item.productId);
                const productDoc = await transaction.get(productRef);
                if (productDoc.exists) {
                    const currentStock = productDoc.data()!.stock;
                    transaction.update(productRef, {
                        stock: currentStock + item.quantity,
                        updatedAt: timestamp,
                    });
                }
            }

            // 2. Refund loyalty points used and deduct earned points
            const pointsUsed = order.loyaltyPointsUsed || 0;
            const earnedPoints = order.loyaltyPointsEarned || 0;
            if (pointsUsed > 0 || earnedPoints > 0) {
                const userRef = db.collection(COLLECTIONS.USERS).doc(order.userId);
                const userDoc = await transaction.get(userRef);
                if (userDoc.exists) {
                    const currentPoints = userDoc.data()!.loyaltyPoints || 0;
                    const refundedBalance = currentPoints + pointsUsed - earnedPoints;
                    transaction.update(userRef, { loyaltyPoints: Math.max(0, refundedBalance) });

                    if (pointsUsed > 0) {
                        const refundTxId = generateId();
                        transaction.set(db.collection(COLLECTIONS.LOYALTY_TRANSACTIONS).doc(refundTxId), {
                            id: refundTxId,
                            userId: order.userId,
                            points: pointsUsed,
                            type: 'refunded',
                            orderId: id,
                            createdAt: timestamp,
                        });
                    }
                    if (earnedPoints > 0) {
                        const deductTxId = generateId();
                        transaction.set(db.collection(COLLECTIONS.LOYALTY_TRANSACTIONS).doc(deductTxId), {
                            id: deductTxId,
                            userId: order.userId,
                            points: -earnedPoints,
                            type: 'cancelled',
                            orderId: id,
                            createdAt: timestamp,
                        });
                    }
                }
            }

            // 3. Cancel the order
            transaction.update(orderRef, {
                status: 'cancelled',
                updatedAt: timestamp,
            });
        });

        sendSuccess(res, null, 'Order cancelled. Stock restored and loyalty points refunded.');
    } catch (error: unknown) {
        logger.error('Order: Cancel order error', { error: error instanceof Error ? error.message : 'Unknown error' });
        // Only surface our own validation/business messages (AppError). Any other error is
        // unexpected (Firestore, bugs, etc.) and must not leak internal details to the client.
        if (error instanceof AppError) {
            sendError(res, error.message, error.statusCode);
            return;
        }
        sendError(res, 'Failed to cancel order', 500);
    }
};
