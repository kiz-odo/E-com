/**
 * Payhere Payment Gateway Configuration
 * https://www.payhere.lk/
 */

import crypto from 'crypto';

const apiBaseUrl = process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}/api`;

export const PAYHERE_CONFIG = {
    merchantId: process.env.PAYHERE_MERCHANT_ID || '',
    merchantSecret: process.env.PAYHERE_SECRET || '',
    sandbox: process.env.PAYHERE_SANDBOX === 'true',
    currency: 'LKR',
    returnUrl: `${apiBaseUrl}/payment-webhook/payhere/return`,
    cancelUrl: `${apiBaseUrl}/payment-webhook/payhere/cancel`,
    notifyUrl: `${apiBaseUrl}/payment-webhook/payhere/notify`,
};

/**
 * Generate Payhere payment hash
 */
export function generatePayhereHash(
    merchantId: string,
    orderId: string,
    amount: number,
    currency: string,
    merchantSecret: string
): string {
    const amountFormatted = parseFloat(amount.toString()).toFixed(2);
    const hashString = `${merchantId}${orderId}${amountFormatted}${currency}${merchantSecret}`;

    return crypto
        .createHash('md5')
        .update(hashString)
        .digest('hex')
        .toUpperCase();
}

/**
 * Initialize Payhere payment
 */
export interface PayherePaymentData {
    orderId: string;
    amount: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    items: string; // Comma-separated product names
}

export function initializePayherePayment(data: PayherePaymentData) {
    const hash = generatePayhereHash(
        PAYHERE_CONFIG.merchantId,
        data.orderId,
        data.amount,
        PAYHERE_CONFIG.currency,
        PAYHERE_CONFIG.merchantSecret
    );

    return {
        sandbox: PAYHERE_CONFIG.sandbox,
        merchant_id: PAYHERE_CONFIG.merchantId,
        return_url: PAYHERE_CONFIG.returnUrl,
        cancel_url: PAYHERE_CONFIG.cancelUrl,
        notify_url: PAYHERE_CONFIG.notifyUrl,
        order_id: data.orderId,
        items: data.items,
        amount: data.amount.toFixed(2),
        currency: PAYHERE_CONFIG.currency,
        hash,
        first_name: data.customerName.split(' ')[0] || data.customerName,
        last_name: data.customerName.split(' ').slice(1).join(' ') || '',
        email: data.customerEmail,
        phone: data.customerPhone,
        address: '',
        city: 'Colombo',
        country: 'Sri Lanka',
    };
}
