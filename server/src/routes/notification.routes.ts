import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

/**
 * @swagger
 * /notifications:
 *   get:
 *     tags: [Notifications]
 *     summary: Get user notifications
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: User notifications with unread count
 */
router.get('/', authenticate, notificationController.getNotifications);

/**
 * @swagger
 * /notifications/send:
 *   post:
 *     tags: [Notifications]
 *     summary: Send a notification (Admin)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, message]
 *             properties:
 *               userId:
 *                 type: string
 *                 description: "Target user ID, or 'all' for broadcast"
 *               type:
 *                 type: string
 *                 enum: [general, order, promotion, delivery]
 *               title:
 *                 type: string
 *                 example: "New Fresh Stock!"
 *               message:
 *                 type: string
 *                 example: "Fresh organic vegetables just arrived!"
 *               title_si:
 *                 type: string
 *               message_si:
 *                 type: string
 *     responses:
 *       201:
 *         description: Notification sent
 */
router.post('/send', authenticate, requireAdmin, validateBody(['title', 'message']), notificationController.sendNotification);

/**
 * @swagger
 * /notifications/read-all:
 *   put:
 *     tags: [Notifications]
 *     summary: Mark all notifications as read
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: All marked as read
 */
router.put('/read-all', authenticate, notificationController.markAllAsRead);

/**
 * @swagger
 * /notifications/{id}/read:
 *   put:
 *     tags: [Notifications]
 *     summary: Mark notification as read
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Marked as read
 */
router.put('/:id/read', authenticate, notificationController.markAsRead);

/**
 * @swagger
 * /notifications/whatsapp:
 *   post:
 *     tags: [Notifications]
 *     summary: Send WhatsApp order summary
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId]
 *             properties:
 *               orderId:
 *                 type: string
 *               phone:
 *                 type: string
 *                 description: "Override phone number"
 *     responses:
 *       200:
 *         description: WhatsApp summary generated with wa.me link
 */
router.post('/whatsapp', authenticate, requireAdmin, validateBody(['orderId']), notificationController.sendWhatsAppSummary);

export default router;
