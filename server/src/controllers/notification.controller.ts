import { Request, Response } from 'express';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now } from '../utils/helpers';
import type { Notification } from '../types';
import logger from '../config/logger';

/**
 * @description Send a notification
 */
export const sendNotification = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, type, title, message, title_si, message_si } = req.body;

        if (!title || !message) {
            sendError(res, 'title and message are required', 400);
            return;
        }

        const id = generateId();
        const timestamp = now();

        const notification = {
            id,
            userId: userId || 'all',
            type: type || 'general',
            title,
            message,
            title_si: title_si || title,
            message_si: message_si || message,
            isRead: false,
            createdAt: timestamp,
        };

        await db.collection(COLLECTIONS.NOTIFICATIONS).doc(id).set(notification);
        sendSuccess(res, notification, 'Notification sent', 201);
    } catch (error: unknown) {
        logger.error('Notification: Send notification error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to send notification', 500);
    }
};

/**
 * @description Get notifications for current user
 */
export const getNotifications = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const snapshot = await db.collection(COLLECTIONS.NOTIFICATIONS)
            .where('userId', 'in', [userId, 'all'])
            .get();

        const notifications = snapshot.docs.map((doc) => doc.data() as Notification);
        notifications.sort((a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        // Only count user-specific notifications as unread (broadcast can't be marked read)
        const unreadCount = notifications.filter((n) => !n.isRead && n.userId !== 'all').length;

        sendSuccess(res, {
            notifications: notifications.slice(0, 50),
            unreadCount,
        }, 'Notifications retrieved');
    } catch (error: unknown) {
        logger.error('Notification: Get notifications error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get notifications', 500);
    }
};

/**
 * @description Mark notification as read (with ownership check)
 */
export const markAsRead = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        const { id } = req.params;

        const doc = await db.collection(COLLECTIONS.NOTIFICATIONS).doc(id).get();
        if (!doc.exists) {
            sendError(res, 'Notification not found', 404);
            return;
        }

        // Ownership check: only the targeted user or admin can mark as read
        const notifData = doc.data()!;

        // Broadcast notifications (userId='all') should not be mutated
        // since that would affect all users' read state
        if (notifData.userId === 'all') {
            sendError(res, 'Cannot mark broadcast notifications as read. They are shared.', 400);
            return;
        }

        if (notifData.userId !== userId && req.user?.role !== 'admin') {
            sendError(res, 'Access denied', 403);
            return;
        }

        await db.collection(COLLECTIONS.NOTIFICATIONS).doc(id).update({ isRead: true });
        sendSuccess(res, null, 'Notification marked as read');
    } catch (error: unknown) {
        logger.error('Notification: Mark notification as read error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to mark notification', 500);
    }
};

/**
 * @description Mark all notifications as read
 */
export const markAllAsRead = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const snapshot = await db.collection(COLLECTIONS.NOTIFICATIONS)
            .where('userId', '==', userId)
            .where('isRead', '==', false)
            .get();

        if (snapshot.empty) {
            sendSuccess(res, null, 'No unread notifications');
            return;
        }

        // Firestore batch limit is 500 — chunk if needed
        const docs = snapshot.docs;
        const BATCH_LIMIT = 500;
        for (let i = 0; i < docs.length; i += BATCH_LIMIT) {
            const batch = db.batch();
            const chunk = docs.slice(i, i + BATCH_LIMIT);
            chunk.forEach((doc) => {
                batch.update(doc.ref, { isRead: true });
            });
            await batch.commit();
        }

        sendSuccess(res, null, 'All notifications marked as read');
    } catch (error: unknown) {
        logger.error('Notification: Mark all notifications as read error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to mark notifications', 500);
    }
};

/**
 * @description Send WhatsApp order summary (placeholder)
 */
export const sendWhatsAppSummary = async (req: Request, res: Response): Promise<void> => {
    try {
        const { orderId, phone } = req.body;

        if (!orderId) {
            sendError(res, 'orderId is required', 400);
            return;
        }

        const orderDoc = await db.collection(COLLECTIONS.ORDERS).doc(orderId).get();
        if (!orderDoc.exists) {
            sendError(res, 'Order not found', 404);
            return;
        }

        const order = orderDoc.data()!;

        // Ownership check: only the order owner or admin can send WhatsApp summary
        const userId = req.user?.uid;
        if (req.user?.role !== 'admin' && order.userId !== userId) {
            sendError(res, 'Access denied', 403);
            return;
        }

        // Build WhatsApp message
        const itemsList = order.items
            .map((item: { productName_en: string; weight: string; quantity: number; totalPrice: number }) => `• ${item.productName_en} (${item.weight}) x${item.quantity} - Rs.${item.totalPrice}`)
            .join('\n');

        const whatsappMessage = `
🥬 *Veggie E-Commerce - Order Confirmation*
━━━━━━━━━━━━━
📦 Order: #${orderId.slice(0, 8).toUpperCase()}
👤 Customer: ${order.userName}
📱 Phone: ${order.userPhone}

🛒 *Items:*
${itemsList}

💰 Subtotal: Rs.${order.subtotal}
🚚 Delivery: Rs.${order.deliveryFee}
🎁 Discount: Rs.${order.discount || 0}
━━━━━━━━━━━━━
💵 *Total: Rs.${order.totalAmount}*

🗓 Delivery: ${order.deliverySlot?.date || 'TBD'} (${order.deliverySlot?.slot || 'TBD'})
📍 Address: ${order.deliveryAddress?.addressLine1 || ''}
💳 Payment: ${order.paymentMethod?.toUpperCase()}

Thank you for your order! 🙏
    `.trim();

        // In production, this would call the WhatsApp API
        const targetPhone = (phone || order.userPhone || '').replace(/[^+\d]/g, '');
        const whatsappUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(whatsappMessage)}`;

        sendSuccess(res, {
            message: whatsappMessage,
            whatsappUrl,
            note: 'In production, this message would be sent automatically via WhatsApp Business API',
        }, 'WhatsApp summary generated');
    } catch (error: unknown) {
        logger.error('Notification: Send WhatsApp summary error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to send WhatsApp summary', 500);
    }
};
