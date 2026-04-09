import { Request, Response } from 'express';
import { db } from '../config/firebase';
import { COLLECTIONS, PAYMENT_METHOD } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now } from '../utils/helpers';
import { generateInvoiceNumber, handlePaymentFailure, generateReconciliationReport } from '../services/payment.service';
import { initializePayherePayment, PAYHERE_CONFIG } from '../config/payhere.config';
import logger from '../config/logger';

const isOnlinePaymentsEnabled = (): boolean => process.env.ENABLE_ONLINE_PAYMENTS === 'true';

/**
 * Check if a payment already exists for the given order and method.
 */
const checkDuplicatePayment = async (orderId: string, method: string): Promise<boolean> => {
    const existing = await db.collection(COLLECTIONS.PAYMENTS)
        .where('orderId', '==', orderId)
        .where('method', '==', method)
        .limit(1)
        .get();
    return !existing.empty;
};

const PAYHERE_CHECKOUT_URL = PAYHERE_CONFIG.sandbox
    ? 'https://sandbox.payhere.lk/pay/checkout'
    : 'https://www.payhere.lk/pay/checkout';

function buildItemsLabel(items: unknown[], orderId: string): string {
    if (!Array.isArray(items) || items.length === 0) {
        return `Order ${orderId}`;
    }

    const names = items
        .map((item) => {
            if (!item || typeof item !== 'object') return '';
            const record = item as Record<string, unknown>;
            return String(record.productName_en || record.productName_si || '').trim();
        })
        .filter(Boolean)
        .slice(0, 4);

    const label = names.join(', ');
    return label.length > 120 ? `${label.slice(0, 117)}...` : (label || `Order ${orderId}`);
}

/**
 * @description Process COD payment
 */
export const processCOD = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        const { orderId } = req.body;

        if (!orderId) {
            sendError(res, 'orderId is required', 400);
            return;
        }

        const orderDoc = await db.collection(COLLECTIONS.ORDERS).doc(orderId).get();
        if (!orderDoc.exists) {
            sendError(res, 'Order not found', 404);
            return;
        }

        // Ownership check: only order owner or admin
        const orderData = orderDoc.data()!;
        if (req.user?.role !== 'admin' && orderData.userId !== userId) {
            sendError(res, 'Access denied', 403);
            return;
        }

        if (orderData.paymentMethod !== PAYMENT_METHOD.COD) {
            sendError(res, 'Order payment method is not COD', 400);
            return;
        }

        if (await checkDuplicatePayment(orderId, 'cod')) {
            sendError(res, 'Payment already exists for this order', 409);
            return;
        }

        const paymentId = generateId();
        const invoiceNumber = await generateInvoiceNumber();
        const timestamp = now();

        const payment = {
            id: paymentId,
            invoiceNumber,
            orderId,
            userId: orderData.userId,
            method: 'cod',
            amount: orderData.totalAmount,
            status: 'pending',
            retryCount: 0,
            createdAt: timestamp,
            updatedAt: timestamp,
        };

        // Atomic batch write: payment + order update
        const batch = db.batch();
        batch.set(db.collection(COLLECTIONS.PAYMENTS).doc(paymentId), payment);
        batch.update(db.collection(COLLECTIONS.ORDERS).doc(orderId), {
            paymentStatus: 'pending',
            invoiceNumber,
        });
        await batch.commit();

        logger.info('COD payment created', { paymentId, orderId, invoiceNumber });
        sendSuccess(res, payment, 'COD payment recorded', 201);
    } catch (error: unknown) {
        logger.error('Failed to process COD payment', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to process COD payment', 500);
    }
};

/**
 * @description Process bank transfer payment (with receipt upload)
 */
export const processBankTransfer = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        const { orderId, receiptUrl, bankReference } = req.body;

        if (!orderId) {
            sendError(res, 'orderId is required', 400);
            return;
        }

        const orderDoc = await db.collection(COLLECTIONS.ORDERS).doc(orderId).get();
        if (!orderDoc.exists) {
            sendError(res, 'Order not found', 404);
            return;
        }

        const orderData = orderDoc.data()!;
        if (req.user?.role !== 'admin' && orderData.userId !== userId) {
            sendError(res, 'Access denied', 403);
            return;
        }

        if (orderData.paymentMethod !== PAYMENT_METHOD.BANK_TRANSFER) {
            sendError(res, 'Order payment method is not bank_transfer', 400);
            return;
        }

        if (await checkDuplicatePayment(orderId, 'bank_transfer')) {
            sendError(res, 'Payment already exists for this order', 409);
            return;
        }

        const paymentId = generateId();
        const invoiceNumber = await generateInvoiceNumber();
        const timestamp = now();

        const payment = {
            id: paymentId,
            invoiceNumber,
            orderId,
            userId: orderData.userId,
            method: 'bank_transfer',
            amount: orderData.totalAmount,
            status: 'pending',
            receiptUrl: receiptUrl || '',
            bankReference: bankReference || '',
            retryCount: 0,
            createdAt: timestamp,
            updatedAt: timestamp,
        };

        // Atomic batch write: payment + order update
        const batch = db.batch();
        batch.set(db.collection(COLLECTIONS.PAYMENTS).doc(paymentId), payment);
        batch.update(db.collection(COLLECTIONS.ORDERS).doc(orderId), {
            paymentStatus: 'pending',
            invoiceNumber,
        });
        await batch.commit();

        logger.info('Bank transfer payment created', { paymentId, orderId, invoiceNumber });
        sendSuccess(res, payment, 'Bank transfer payment recorded', 201);
    } catch (error: unknown) {
        logger.error('Failed to process bank transfer', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to process bank transfer', 500);
    }
};

/**
 * @description Initiate online payment (Payhere)
 * Generates signed Payhere checkout payload and records a pending payment atomically.
 */
export const processOnlinePayment = async (req: Request, res: Response): Promise<void> => {
    try {
        if (!isOnlinePaymentsEnabled()) {
            sendError(res, 'Online card payments are temporarily unavailable. Please use COD or bank transfer.', 503);
            return;
        }

        const userId = req.user?.uid;
        const { orderId } = req.body;

        if (!orderId) {
            sendError(res, 'orderId is required', 400);
            return;
        }

        const orderDoc = await db.collection(COLLECTIONS.ORDERS).doc(orderId).get();
        if (!orderDoc.exists) {
            sendError(res, 'Order not found', 404);
            return;
        }

        const orderData = orderDoc.data()!;
        if (req.user?.role !== 'admin' && orderData.userId !== userId) {
            sendError(res, 'Access denied', 403);
            return;
        }

        if (orderData.paymentMethod !== PAYMENT_METHOD.ONLINE) {
            sendError(res, 'Order payment method is not online', 400);
            return;
        }

        if (await checkDuplicatePayment(orderId, PAYMENT_METHOD.ONLINE)) {
            sendError(res, 'Payment already exists for this order', 409);
            return;
        }

        if (
            process.env.NODE_ENV === 'production'
            && (!PAYHERE_CONFIG.merchantId || !PAYHERE_CONFIG.merchantSecret)
        ) {
            sendError(res, 'Online payment gateway is not configured', 503);
            return;
        }

        let customerName = String(orderData.userName || '').trim();
        let customerEmail = String(req.user?.email || orderData.userEmail || '').trim();
        let customerPhone = String(orderData.userPhone || '').trim();

        try {
            const userDoc = await db.collection(COLLECTIONS.USERS).doc(orderData.userId).get();
            if (userDoc.exists) {
                const userData = userDoc.data()!;
                customerName = customerName || String(userData.name || '').trim();
                customerEmail = customerEmail || String(userData.email || '').trim();
                customerPhone = customerPhone || String(userData.phone || '').trim();
            }
        } catch (error: unknown) {
            logger.warn('Failed to enrich online payment customer profile', {
                orderId,
                userId: orderData.userId,
                error: error instanceof Error ? error.message : 'Unknown error',
            });
        }

        if (!customerName) customerName = 'Veggie Customer';

        if (!customerEmail) {
            sendError(res, 'Customer email is required for online payment', 400);
            return;
        }

        if (!customerPhone) {
            sendError(res, 'Customer phone is required for online payment', 400);
            return;
        }

        const amount = Number(orderData.totalAmount || 0);
        if (!Number.isFinite(amount) || amount <= 0) {
            sendError(res, 'Invalid order amount for online payment', 400);
            return;
        }

        const paymentId = generateId();
        const invoiceNumber = await generateInvoiceNumber();
        const timestamp = now();

        const payherePayload = initializePayherePayment({
            orderId,
            amount,
            customerName,
            customerEmail,
            customerPhone,
            items: buildItemsLabel(orderData.items || [], orderId),
        });

        const payment = {
            id: paymentId,
            invoiceNumber,
            orderId,
            userId: orderData.userId,
            method: PAYMENT_METHOD.ONLINE,
            gateway: 'payhere',
            amount,
            currency: PAYHERE_CONFIG.currency,
            status: 'pending',
            payhereStatusCode: '0',
            retryCount: 0,
            createdAt: timestamp,
            updatedAt: timestamp,
        };

        const batch = db.batch();
        batch.set(db.collection(COLLECTIONS.PAYMENTS).doc(paymentId), payment);
        batch.update(db.collection(COLLECTIONS.ORDERS).doc(orderId), {
            paymentStatus: 'pending',
            invoiceNumber,
            updatedAt: timestamp,
        });
        await batch.commit();

        logger.info('Online payment initiated', {
            paymentId,
            orderId,
            invoiceNumber,
            amount,
            sandbox: PAYHERE_CONFIG.sandbox,
        });

        sendSuccess(res, {
            paymentId,
            invoiceNumber,
            checkoutUrl: PAYHERE_CHECKOUT_URL,
            payherePayload,
        }, 'Online payment initiated', 201);
    } catch (error: unknown) {
        logger.error('Failed to initiate online payment', {
            error: error instanceof Error ? error.message : 'Unknown error',
            orderId: req.body?.orderId,
            userId: req.user?.uid,
        });
        sendError(res, 'Failed to initiate online payment', 500);
    }
};

/**
 * @description Verify payment (Admin)
 */
export const verifyPayment = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status || !['completed', 'failed', 'refunded'].includes(status)) {
            sendError(res, 'Status must be one of: completed, failed, refunded', 400);
            return;
        }

        const paymentDoc = await db.collection(COLLECTIONS.PAYMENTS).doc(id).get();
        if (!paymentDoc.exists) {
            sendError(res, 'Payment not found', 404);
            return;
        }

        // Atomic batch: update payment + order payment status
        const orderId = paymentDoc.data()!.orderId;
        const batch = db.batch();
        batch.update(db.collection(COLLECTIONS.PAYMENTS).doc(id), { status, updatedAt: now() });
        batch.update(db.collection(COLLECTIONS.ORDERS).doc(orderId), { paymentStatus: status });
        await batch.commit();

        const updated = await db.collection(COLLECTIONS.PAYMENTS).doc(id).get();
        sendSuccess(res, updated.data(), 'Payment verified');
    } catch (error: unknown) {
        sendError(res, 'Failed to verify payment', 500);
    }
};

/**
 * @description Get payment by order ID
 */
export const getPaymentByOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        const { orderId } = req.params;

        // Verify order ownership
        const orderDoc = await db.collection(COLLECTIONS.ORDERS).doc(orderId).get();
        if (!orderDoc.exists) {
            sendError(res, 'Order not found', 404);
            return;
        }
        const orderData = orderDoc.data()!;
        if (req.user?.role !== 'admin' && orderData.userId !== userId) {
            sendError(res, 'Access denied', 403);
            return;
        }

        const snapshot = await db.collection(COLLECTIONS.PAYMENTS)
            .where('orderId', '==', orderId)
            .get();

        if (snapshot.empty) {
            sendError(res, 'Payment not found', 404);
            return;
        }

        const payments = snapshot.docs.map(doc => doc.data());
        sendSuccess(res, payments, 'Payments retrieved');
    } catch (error: unknown) {
        sendError(res, 'Failed to get payment', 500);
    }
};

/**
 * @description Retry a failed payment
 */
export const retryPayment = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        const paymentDoc = await db.collection(COLLECTIONS.PAYMENTS).doc(id).get();
        if (!paymentDoc.exists) {
            sendError(res, 'Payment not found', 404);
            return;
        }

        const data = paymentDoc.data()!;

        // Verify ownership
        if (req.user?.role !== 'admin' && data.userId !== req.user?.uid) {
            sendError(res, 'Access denied', 403);
            return;
        }

        if (data.status === 'completed') {
            sendError(res, 'Payment already completed', 400);
            return;
        }

        const retryInfo = await handlePaymentFailure(id, data.orderId, 'Manual retry requested');
        sendSuccess(res, retryInfo, 'Payment retry scheduled');
    } catch (error: unknown) {
        logger.error('Failed to retry payment', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to retry payment', 500);
    }
};

/**
 * @description Get payment reconciliation report (Admin)
 */
export const getReconciliationReport = async (req: Request, res: Response): Promise<void> => {
    try {
        const { from, to } = req.query;

        if (!from || !to) {
            sendError(res, 'from and to query params required (ISO date strings)', 400);
            return;
        }

        const report = await generateReconciliationReport(from as string, to as string);
        sendSuccess(res, report, 'Reconciliation report generated');
    } catch (error: unknown) {
        logger.error('Failed to generate reconciliation report', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to generate reconciliation report', 500);
    }
};