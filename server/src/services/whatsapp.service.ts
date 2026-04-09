import logger from '../config/logger';

/**
 * WhatsApp Business API Integration Service.
 * Uses Meta Cloud API (graph.facebook.com) for sending messages.
 *
 * Environment variables:
 * - WHATSAPP_API_URL (default: https://graph.facebook.com/v18.0)
 * - WHATSAPP_PHONE_NUMBER_ID
 * - WHATSAPP_ACCESS_TOKEN
 * - WHATSAPP_VERIFY_TOKEN
 */

const WA_CONFIG = {
    apiUrl: process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v18.0',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || '',
};

// Daily message counter (resets at midnight)
let dailyMessageCount = 0;
let lastResetDate = new Date().toDateString();
const DAILY_LIMIT = 1000;

function checkDailyLimit(): boolean {
    const today = new Date().toDateString();
    if (today !== lastResetDate) {
        dailyMessageCount = 0;
        lastResetDate = today;
    }
    return dailyMessageCount < DAILY_LIMIT;
}

interface WaResult {
    success: boolean;
    messageId?: string;
    error?: string;
}

type WaPayload = Record<string, unknown>;

type OrderMessageItem = {
    productName_en: string;
    quantity: number;
};

type OrderMessagePayload = {
    id: string;
    items?: OrderMessageItem[];
    totalAmount?: number;
    deliverySlot?: {
        date?: string;
        slot?: string;
    };
    paymentMethod?: string;
};

type WaApiResponse = {
    messages?: Array<{ id?: string }>;
    error?: { message?: string };
};

/**
 * Format Sri Lankan phone number to international format.
 * Handles: +94771234567, 0771234567, 94771234567, 771234567
 */
export function formatPhoneNumber(phone: string): string {
    const cleaned = phone.replace(/[\s\-()]/g, '');

    if (cleaned.startsWith('+94')) return cleaned;
    if (cleaned.startsWith('94') && cleaned.length >= 11) return `+${cleaned}`;
    if (cleaned.startsWith('0') && cleaned.length === 10) return `+94${cleaned.slice(1)}`;
    if (cleaned.length === 9 && /^7/.test(cleaned)) return `+94${cleaned}`;

    return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

/**
 * Send a WhatsApp message via Meta Cloud API.
 */
async function sendMessage(phone: string, payload: WaPayload): Promise<WaResult> {
    if (!WA_CONFIG.phoneNumberId || !WA_CONFIG.accessToken) {
        logger.info('WhatsApp (dry-run):', { phone, type: payload.type });
        return { success: true, messageId: 'dry-run' };
    }

    if (!checkDailyLimit()) {
        logger.warn('WhatsApp: Daily message limit reached');
        return { success: false, error: 'Daily message limit reached' };
    }

    const formattedPhone = formatPhoneNumber(phone);
    const url = `${WA_CONFIG.apiUrl}/${WA_CONFIG.phoneNumberId}/messages`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${WA_CONFIG.accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                messaging_product: 'whatsapp',
                to: formattedPhone.replace('+', ''),
                ...payload,
            }),
        });

        const data = (await response.json()) as WaApiResponse;

        if (!response.ok) {
            logger.error('WhatsApp: API error', { status: response.status, error: data.error });
            return { success: false, error: data.error?.message || 'API error' };
        }

        dailyMessageCount++;
        const messageId = data.messages?.[0]?.id;
        logger.info('WhatsApp: Message sent', { phone: formattedPhone, messageId });
        return { success: true, messageId };
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('WhatsApp: Failed to send', { phone, error: message });
        return { success: false, error: message };
    }
}

/**
 * Send plain text message.
 */
export async function sendTextMessage(phone: string, message: string): Promise<WaResult> {
    return sendMessage(phone, {
        type: 'text',
        text: { body: message },
    });
}

/**
 * Send template message (pre-approved by Meta).
 */
export async function sendTemplateMessage(
    phone: string,
    templateName: string,
    languageCode: string = 'en',
    variables: string[] = [],
): Promise<WaResult> {
    const components = variables.length > 0
        ? [{
            type: 'body',
            parameters: variables.map(v => ({ type: 'text', text: v })),
        }]
        : [];

    return sendMessage(phone, {
        type: 'template',
        template: {
            name: templateName,
            language: { code: languageCode },
            components,
        },
    });
}

/**
 * Send order confirmation via WhatsApp.
 */
export async function sendOrderConfirmation(phone: string, order: OrderMessagePayload): Promise<WaResult> {
    const items = (order.items || [])
        .map((i) => `- ${i.productName_en} x${i.quantity}`)
        .join('\n');

    const message =
        `*Order Confirmed!* \n\n` +
        `Order: #${order.id?.slice(0, 8)}\n` +
        `Items:\n${items}\n\n` +
        `Total: LKR ${(order.totalAmount || 0).toFixed(2)}\n` +
        `Delivery: ${order.deliverySlot?.date} (${order.deliverySlot?.slot})\n` +
        `Payment: ${order.paymentMethod?.toUpperCase()}\n\n` +
        `Thank you for your order!`;

    return sendTextMessage(phone, message);
}

/**
 * Send order status update via WhatsApp.
 */
export async function sendOrderStatusUpdate(phone: string, orderId: string, newStatus: string): Promise<WaResult> {
    const statusEmoji: Record<string, string> = {
        confirmed: '✅',
        processing: '📦',
        out_for_delivery: '🚚',
        delivered: '🎉',
        cancelled: '❌',
    };

    const emoji = statusEmoji[newStatus] || '📋';
    const message = `${emoji} *Order Update*\n\nOrder #${orderId.slice(0, 8)}\nStatus: ${newStatus.replace(/_/g, ' ').toUpperCase()}`;

    return sendTextMessage(phone, message);
}

/**
 * Send delivery notification.
 */
export async function sendDeliveryNotification(
    phone: string,
    orderId: string,
    driverName: string,
    estimatedTime: string,
): Promise<WaResult> {
    const message =
        `🚚 *Delivery Update*\n\n` +
        `Order #${orderId.slice(0, 8)}\n` +
        `Driver: ${driverName}\n` +
        `Estimated arrival: ${estimatedTime}\n\n` +
        `Please be available to receive your order.`;

    return sendTextMessage(phone, message);
}

/**
 * Send payment receipt.
 */
export async function sendPaymentReceipt(
    phone: string,
    orderId: string,
    amount: number,
    method: string,
): Promise<WaResult> {
    const message =
        `💰 *Payment Received*\n\n` +
        `Order #${orderId.slice(0, 8)}\n` +
        `Amount: LKR ${amount.toFixed(2)}\n` +
        `Method: ${method.replace(/_/g, ' ').toUpperCase()}\n\n` +
        `Thank you!`;

    return sendTextMessage(phone, message);
}

/**
 * Verify webhook for Meta WhatsApp Business API setup.
 */
export function verifyWebhook(mode: string, token: string, challenge: string): string | null {
    if (mode === 'subscribe' && token === WA_CONFIG.verifyToken) {
        logger.info('WhatsApp: Webhook verified');
        return challenge;
    }
    logger.warn('WhatsApp: Webhook verification failed');
    return null;
}

/**
 * Process incoming webhook messages.
 */
export function processWebhookMessage(body: unknown): void {
    const entries = Array.isArray((body as { entry?: unknown[] } | undefined)?.entry)
        ? ((body as { entry: unknown[] }).entry)
        : [];
    for (const entry of entries) {
        const changes = Array.isArray((entry as { changes?: unknown[] } | undefined)?.changes)
            ? ((entry as { changes: unknown[] }).changes)
            : [];
        for (const change of changes) {
            const typedChange = change as { field?: string; value?: { messages?: unknown[] } };
            if (typedChange.field !== 'messages') continue;
            const messages = typedChange.value?.messages || [];
            for (const msg of messages) {
                const typedMsg = msg as { from?: string; type?: string; text?: { body?: string } };
                logger.info('WhatsApp: Incoming message', {
                    from: typedMsg.from,
                    type: typedMsg.type,
                    text: typedMsg.text?.body?.slice(0, 100),
                });
            }
        }
    }
}

/**
 * Get WhatsApp service statistics.
 */
export function getStats(): { dailyCount: number; dailyLimit: number; configured: boolean } {
    return {
        dailyCount: dailyMessageCount,
        dailyLimit: DAILY_LIMIT,
        configured: !!(WA_CONFIG.phoneNumberId && WA_CONFIG.accessToken),
    };
}
