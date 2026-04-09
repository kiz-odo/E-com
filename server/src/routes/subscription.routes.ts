import { Router } from 'express';
import * as subController from '../controllers/subscription.controller';
import { authenticate } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import { sensitiveLimiter } from '../middleware/rateLimiter';
import { createSubscriptionSchema, updateSubscriptionSchema } from '../validators/schemas';

const router = Router();

/**
 * @swagger
 * /subscriptions:
 *   post:
 *     tags: [Subscriptions]
 *     summary: Create a subscription (Weekly/Monthly veggie box)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, items]
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [weekly, monthly]
 *                 example: weekly
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     productId:
 *                       type: string
 *                     quantity:
 *                       type: number
 *                     weight:
 *                       type: string
 *               deliveryAddress:
 *                 type: object
 *               deliverySlot:
 *                 type: string
 *                 enum: [morning, afternoon, evening]
 *     responses:
 *       201:
 *         description: Subscription created
 */
router.post('/', authenticate, sensitiveLimiter, validateSchema(createSubscriptionSchema), subController.createSubscription);

/**
 * @swagger
 * /subscriptions:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Get user subscriptions
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: User subscriptions
 */
router.get('/', authenticate, subController.getSubscriptions);

/**
 * @swagger
 * /subscriptions/{id}:
 *   put:
 *     tags: [Subscriptions]
 *     summary: Update subscription
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               items:
 *                 type: array
 *               type:
 *                 type: string
 *                 enum: [weekly, monthly]
 *     responses:
 *       200:
 *         description: Subscription updated
 */
router.put('/:id', authenticate, validateSchema(updateSubscriptionSchema), subController.updateSubscription);

/**
 * @swagger
 * /subscriptions/{id}:
 *   delete:
 *     tags: [Subscriptions]
 *     summary: Cancel subscription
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
 *         description: Subscription cancelled
 */
router.delete('/:id', authenticate, subController.cancelSubscription);

export default router;
