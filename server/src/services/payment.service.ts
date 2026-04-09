import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import logger from '../config/logger';
import { now } from '../utils/helpers';

/**
 * Payment Service — handles invoice generation, retry logic, reconciliation
 */

// ─── Sequential Invoice Number Generator ───────────────────────────────────────

/**
 * Generates a sequential invoice number using a Firestore counter.
 * Format: INV-YYYYMM-XXXXX (e.g. INV-202506-00042)
 *
 * Uses Firestore transaction to ensure atomicity.
 */
export async function generateInvoiceNumber(): Promise<string> {
    const counterRef = db.collection('_counters').doc('invoices');
    const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');

    const invoiceNumber = await db.runTransaction(async (transaction) => {
        const doc = await transaction.get(counterRef);
        let currentSeq = 0;
        let currentMonth = yearMonth;

        if (doc.exists) {
            const data = doc.data()!;
            currentMonth = data.yearMonth || yearMonth;
            currentSeq = data.sequence || 0;

            // Reset sequence on new month
            if (currentMonth !== yearMonth) {
                currentSeq = 0;
            }
        }

        const newSeq = currentSeq + 1;
        transaction.set(counterRef, {
            yearMonth,
            sequence: newSeq,
            updatedAt: now(),
        });

        return `INV-${yearMonth}-${String(newSeq).padStart(5, '0')}`;
    });

    return invoiceNumber;
}

// ─── Payment Retry Logic ────────────────────────────────────────────────────

const MAX_RETRIES = 3;
const RETRY_DELAYS = [30 * 1000, 2 * 60 * 1000, 10 * 60 * 1000]; // 30s, 2min, 10min

interface PaymentRetryInfo {
    paymentId: string;
    orderId: string;
    retryCount: number;
    lastRetryAt: string;
    nextRetryAt: string | null;
    maxRetries: number;
    status: 'pending' | 'retrying' | 'exhausted';
}

type PaymentRecord = Record<string, unknown> & {
    id: string;
    orderId: string;
    amount: number;
    method: string;
    status: string;
};

type OrderRecord = Record<string, unknown> & {
    id: string;
    totalAmount: number;
    paymentMethod?: string;
    paymentStatus?: string;
};

/**
 * Record a payment attempt failure and schedule a retry if under max retries.
 */
export async function handlePaymentFailure(
    paymentId: string,
    orderId: string,
    errorDetails: string
): Promise<PaymentRetryInfo> {
    const paymentRef = db.collection(COLLECTIONS.PAYMENTS).doc(paymentId);
    const paymentDoc = await paymentRef.get();

    if (!paymentDoc.exists) {
        throw new Error(`Payment ${paymentId} not found`);
    }

    const data = paymentDoc.data()!;
    const retryCount = (data.retryCount || 0) + 1;
    const timestamp = now();

    let nextRetryAt: string | null = null;
    let retryStatus: 'retrying' | 'exhausted' = 'exhausted';

    if (retryCount <= MAX_RETRIES) {
        const delay = RETRY_DELAYS[retryCount - 1] || RETRY_DELAYS[RETRY_DELAYS.length - 1];
        nextRetryAt = new Date(Date.now() + delay).toISOString();
        retryStatus = 'retrying';
    }

    await paymentRef.update({
        retryCount,
        lastRetryAt: timestamp,
        nextRetryAt,
        retryStatus,
        lastError: errorDetails,
        updatedAt: timestamp,
    });

    // Log payment retry event
    logger.warn('Payment failure recorded', {
        paymentId,
        orderId,
        retryCount,
        maxRetries: MAX_RETRIES,
        nextRetryAt,
        error: errorDetails,
    });

    // If retries exhausted, mark payment as failed
    if (retryStatus === 'exhausted') {
        const batch = db.batch();
        batch.update(paymentRef, { status: 'failed', updatedAt: timestamp });
        batch.update(db.collection(COLLECTIONS.ORDERS).doc(orderId), {
            paymentStatus: 'failed',
            updatedAt: timestamp,
        });
        await batch.commit();

        logger.error('Payment retries exhausted — marked as failed', {
            paymentId,
            orderId,
        });
    }

    return {
        paymentId,
        orderId,
        retryCount,
        lastRetryAt: timestamp,
        nextRetryAt,
        maxRetries: MAX_RETRIES,
        status: retryStatus,
    };
}

/**
 * Get all payments pending retry.
 */
export async function getPendingRetries(): Promise<PaymentRecord[]> {
    const snapshot = await db.collection(COLLECTIONS.PAYMENTS)
        .where('retryStatus', '==', 'retrying')
        .where('nextRetryAt', '<=', now())
        .get();

    return snapshot.docs.map(doc => {
        const data = doc.data() as Record<string, unknown>;
        return {
            id: doc.id,
            orderId: String(data.orderId || ''),
            amount: Number(data.amount || 0),
            method: String(data.method || 'unknown'),
            status: String(data.status || 'pending'),
            ...data,
        } as PaymentRecord;
    });
}

// ─── Payment Reconciliation ────────────────────────────────────────────────────

export interface ReconciliationReport {
    generatedAt: string;
    period: { from: string; to: string };
    summary: {
        totalOrders: number;
        totalPayments: number;
        matchedPayments: number;
        unmatchedOrders: number;
        unmatchedPayments: number;
        totalRevenue: number;
        byMethod: Record<string, { count: number; amount: number }>;
        byStatus: Record<string, number>;
    };
    issues: ReconciliationIssue[];
}

interface ReconciliationIssue {
    type: 'missing_payment' | 'status_mismatch' | 'amount_mismatch' | 'orphan_payment';
    orderId?: string;
    paymentId?: string;
    details: string;
}

/**
 * Generate a payment reconciliation report for a date range.
 * Compares orders with their payments to find discrepancies.
 */
export async function generateReconciliationReport(
    fromDate: string,
    toDate: string
): Promise<ReconciliationReport> {
    // Fetch orders in date range
    const ordersSnap = await db.collection(COLLECTIONS.ORDERS)
        .where('createdAt', '>=', fromDate)
        .where('createdAt', '<=', toDate)
        .get();

    // Fetch payments in date range
    const paymentsSnap = await db.collection(COLLECTIONS.PAYMENTS)
        .where('createdAt', '>=', fromDate)
        .where('createdAt', '<=', toDate)
        .get();

    const orders = ordersSnap.docs.map(d => d.data() as OrderRecord);
    const payments = paymentsSnap.docs.map(d => {
        const data = d.data() as Record<string, unknown>;
        return {
            id: String(data.id || d.id),
            orderId: String(data.orderId || ''),
            amount: Number(data.amount || 0),
            method: String(data.method || 'unknown'),
            status: String(data.status || 'pending'),
            ...data,
        } as PaymentRecord;
    });

    // Build payment lookup by orderId
    const paymentsByOrder = new Map<string, PaymentRecord[]>();
    for (const p of payments) {
        const existing = paymentsByOrder.get(p.orderId) || [];
        existing.push(p);
        paymentsByOrder.set(p.orderId, existing);
    }

    // Build order lookup by id
    const orderIds = new Set(orders.map(o => o.id));

    const issues: ReconciliationIssue[] = [];
    const byMethod: Record<string, { count: number; amount: number }> = {};
    const byStatus: Record<string, number> = {};
    let totalRevenue = 0;
    let matchedPayments = 0;

    // Check each order has a matching payment
    for (const order of orders) {
        const orderPayments = paymentsByOrder.get(order.id);

        if (!orderPayments || orderPayments.length === 0) {
            if (order.paymentMethod !== 'cod' || order.paymentStatus !== 'pending') {
                issues.push({
                    type: 'missing_payment',
                    orderId: order.id,
                    details: `Order ${order.id} (${order.paymentMethod}) has no payment record. Status: ${order.paymentStatus}`,
                });
            }
            continue;
        }

        for (const payment of orderPayments) {
            matchedPayments++;

            // Check amount match
            if (Math.abs(payment.amount - order.totalAmount) > 0.01) {
                issues.push({
                    type: 'amount_mismatch',
                    orderId: order.id,
                    paymentId: payment.id,
                    details: `Order amount ${order.totalAmount} != Payment amount ${payment.amount}`,
                });
            }

            // Check status consistency
            if (payment.status !== order.paymentStatus) {
                issues.push({
                    type: 'status_mismatch',
                    orderId: order.id,
                    paymentId: payment.id,
                    details: `Payment status "${payment.status}" != Order paymentStatus "${order.paymentStatus}"`,
                });
            }

            // Aggregate by method
            if (!byMethod[payment.method]) {
                byMethod[payment.method] = { count: 0, amount: 0 };
            }
            byMethod[payment.method].count++;
            byMethod[payment.method].amount += payment.amount;

            // Aggregate by status
            byStatus[payment.status] = (byStatus[payment.status] || 0) + 1;

            if (payment.status === 'completed') {
                totalRevenue += payment.amount;
            }
        }
    }

    // Check for orphan payments (payment without order)
    for (const payment of payments) {
        if (!orderIds.has(payment.orderId)) {
            issues.push({
                type: 'orphan_payment',
                paymentId: payment.id,
                orderId: payment.orderId,
                details: `Payment ${payment.id} references non-existent order ${payment.orderId}`,
            });
        }
    }

    const report: ReconciliationReport = {
        generatedAt: now(),
        period: { from: fromDate, to: toDate },
        summary: {
            totalOrders: orders.length,
            totalPayments: payments.length,
            matchedPayments,
            unmatchedOrders: issues.filter(i => i.type === 'missing_payment').length,
            unmatchedPayments: issues.filter(i => i.type === 'orphan_payment').length,
            totalRevenue,
            byMethod,
            byStatus,
        },
        issues,
    };

    logger.info('Reconciliation report generated', {
        period: report.period,
        totalOrders: report.summary.totalOrders,
        totalPayments: report.summary.totalPayments,
        issueCount: report.issues.length,
    });

    return report;
}
