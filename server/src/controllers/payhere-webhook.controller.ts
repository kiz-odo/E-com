import { Request, Response } from 'express';
import crypto from 'crypto';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { generatePayhereHash, PAYHERE_CONFIG } from '../config/payhere.config';
import logger from '../config/logger';
import { now } from '../utils/helpers';

const clientBaseUrl = process.env.CORS_ORIGINS?.split(',')[0] || 'http://localhost:3000';

/**
 * Timing-safe string comparison to prevent timing attacks on hash verification.
 */
function timingSafeCompare(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    try {
        return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
    } catch {
        return false;
    }
}

/**
 * @description Handle Payhere payment notification webhook
 * Uses timing-safe comparison for hash verification.
 * Validates merchant_id matches our configuration.
 * Uses atomic batch writes for payment + order updates.
 */
export const handlePayhereNotify = async (req: Request, res: Response): Promise<void> => {
    try {
        const {
            merchant_id,
            order_id,
            payhere_amount,
            payhere_currency,
            status_code,
            md5sig,
            payment_id,
        } = req.body;

        if (!merchant_id || !order_id || !payhere_amount || !payhere_currency || !status_code || !md5sig) {
            logger.warn('Payhere webhook: Missing required fields', {
                orderId: order_id,
                ip: req.ip,
            });
            res.status(400).send('Missing required fields');
            return;
        }

        // Validate merchant_id matches our config
        if (merchant_id !== PAYHERE_CONFIG.merchantId) {
            logger.warn('Payhere webhook: merchant_id mismatch', {
                received: merchant_id,
                expected: PAYHERE_CONFIG.merchantId,
            });
            res.status(400).send('Invalid merchant');
            return;
        }

        if (payhere_currency !== PAYHERE_CONFIG.currency) {
            logger.warn('Payhere webhook: currency mismatch', {
                received: payhere_currency,
                expected: PAYHERE_CONFIG.currency,
                orderId: order_id,
            });
            res.status(400).send('Invalid currency');
            return;
        }

        const paidAmount = parseFloat(payhere_amount);
        if (!Number.isFinite(paidAmount) || paidAmount <= 0) {
            logger.warn('Payhere webhook: invalid amount', {
                orderId: order_id,
                amount: payhere_amount,
            });
            res.status(400).send('Invalid amount');
            return;
        }

        // Verify hash with timing-safe comparison
        const expectedHash = generatePayhereHash(
            merchant_id,
            order_id,
            paidAmount,
            payhere_currency,
            PAYHERE_CONFIG.merchantSecret
        );

        if (!timingSafeCompare(md5sig?.toUpperCase() || '', expectedHash)) {
            logger.warn('Payhere webhook: Invalid signature', {
                orderId: order_id,
                ip: req.ip,
            });
            res.status(400).send('Invalid signature');
            return;
        }

        // Determine payment status
        const statusMap: Record<string, string> = {
            '2': 'completed',
            '0': 'pending',
            '-1': 'cancelled',
            '-2': 'failed',
            '-3': 'charged_back',
        };
        const mappedStatus = statusMap[status_code] || 'failed';
        const orderPaymentStatus = mappedStatus === 'completed'
            ? 'completed'
            : (mappedStatus === 'pending' ? 'pending' : 'failed');

        const snapshot = await db.collection(COLLECTIONS.PAYMENTS)
            .where('orderId', '==', order_id)
            .where('method', '==', 'online')
            .limit(1)
            .get();

        if (!snapshot.empty) {
            const paymentDoc = snapshot.docs[0];
            const existingPayment = paymentDoc.data();
            const timestamp = now();

            const expectedAmount = Number(existingPayment.amount || 0);
            if (!Number.isFinite(expectedAmount) || Math.abs(expectedAmount - paidAmount) > 0.01) {
                logger.warn('Payhere webhook: amount mismatch', {
                    orderId: order_id,
                    expectedAmount,
                    paidAmount,
                    paymentId: existingPayment.id,
                });
                res.status(400).send('Amount mismatch');
                return;
            }

            // Idempotent acknowledge for duplicate completion notifications.
            if (existingPayment.status === 'completed' && mappedStatus === 'completed') {
                logger.info('Payhere webhook duplicate completion ignored', {
                    orderId: order_id,
                    paymentId: existingPayment.id,
                    transactionId: payment_id,
                });
                res.status(200).send('OK');
                return;
            }

            // Atomic batch update
            const batch = db.batch();
            batch.update(paymentDoc.ref, {
                status: mappedStatus,
                gateway: 'payhere',
                payhereStatusCode: status_code,
                transactionId: payment_id,
                payhereAmount: paidAmount,
                payhereCurrency: payhere_currency,
                updatedAt: timestamp,
                retryStatus: mappedStatus === 'completed' ? null : existingPayment.retryStatus,
            });
            batch.update(db.collection(COLLECTIONS.ORDERS).doc(order_id), {
                paymentStatus: orderPaymentStatus,
                updatedAt: timestamp,
            });
            await batch.commit();

            logger.info('Payhere webhook processed', {
                orderId: order_id,
                paymentId: payment_id,
                status: mappedStatus,
                statusCode: status_code,
                amount: paidAmount,
            });
        } else {
            logger.warn('Payhere webhook: No payment found for order', {
                orderId: order_id,
            });
        }

        res.status(200).send('OK');
    } catch (error: unknown) {
        logger.error('Payhere webhook error', { error: (error instanceof Error ? error.message : 'Unknown error') });
        res.status(500).send('ERROR');
    }
};

/**
 * @description Handle Payhere payment return (success)
 */
export const handlePayhereReturn = async (req: Request, res: Response): Promise<void> => {
    const { order_id } = req.query;
    // Sanitize order_id before using in redirect
    const safeOrderId = String(order_id || '').replace(/[^a-zA-Z0-9-_]/g, '');
    res.redirect(`${clientBaseUrl}/orders/${safeOrderId}?payment=success`);
};

/**
 * @description Handle Payhere payment cancel
 */
export const handlePayhereCancel = async (req: Request, res: Response): Promise<void> => {
    const { order_id } = req.query;
    const safeOrderId = String(order_id || '').replace(/[^a-zA-Z0-9-_]/g, '');
    res.redirect(`${clientBaseUrl}/orders/${safeOrderId}?payment=cancelled`);
};
