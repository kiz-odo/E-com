import { Router } from 'express';
import * as orderController from '../controllers/order.controller';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import { sensitiveLimiter } from '../middleware/rateLimiter';
import { createOrderSchema, updateOrderStatusSchema } from '../validators/schemas';

const router = Router();

/**
 * @swagger
 * /orders:
 *   post:
 *     tags: [Orders]
 *     summary: Create a new order
 *     description: Places an order with delivery scheduling, minimum order validation, and loyalty points
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items, deliverySlot, deliveryAddress, paymentMethod]
 *             properties:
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
 *               deliverySlot:
 *                 type: object
 *                 properties:
 *                   date:
 *                     type: string
 *                     example: "2026-02-20"
 *                   slot:
 *                     type: string
 *                     enum: [morning, afternoon, evening]
 *               deliveryAddress:
 *                 type: object
 *                 properties:
 *                   addressLine1:
 *                     type: string
 *                     example: "123 Galle Road"
 *                   city:
 *                     type: string
 *                     example: Colombo
 *                   postalCode:
 *                     type: string
 *                   contactPhone:
 *                     type: string
 *               paymentMethod:
 *                 type: string
 *                 enum: [cod, bank_transfer, online]
 *               loyaltyPointsToUse:
 *                 type: number
 *                 default: 0
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Order placed
 *       400:
 *         description: Minimum order not met or validation error
 */
router.post('/', authenticate, sensitiveLimiter, validateSchema(createOrderSchema), orderController.createOrder);

/**
 * @swagger
 * /orders/history:
 *   get:
 *     tags: [Orders]
 *     summary: Get order history for current user
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Order history with pagination
 */
router.get('/history', authenticate, orderController.getOrderHistory);

/**
 * @swagger
 * /orders/all:
 *   get:
 *     tags: [Orders]
 *     summary: Get all orders (Admin)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, confirmed, processing, out_for_delivery, delivered, cancelled]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: All orders retrieved
 */
router.get('/all', authenticate, requireAdmin, orderController.getAllOrders);

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Get order by ID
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
 *         description: Order details
 */
/**
 * @swagger
 * /orders/{id}/tracking:
 *   get:
 *     tags: [Orders]
 *     summary: Get live delivery tracking for an order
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
 *         description: Tracking info (status, driver location, destination)
 */
router.get('/:id/tracking', authenticate, orderController.getOrderTracking);

router.get('/:id', authenticate, orderController.getOrderById);

/**
 * @swagger
 * /orders/{id}/status:
 *   put:
 *     tags: [Orders]
 *     summary: Update order status (Admin)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [pending, confirmed, processing, out_for_delivery, delivered, cancelled]
 *               driverId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Order status updated
 */
router.put('/:id/status', authenticate, requireAdmin, validateSchema(updateOrderStatusSchema), orderController.updateOrderStatus);

/**
 * @swagger
 * /orders/{id}/cancel:
 *   put:
 *     tags: [Orders]
 *     summary: Cancel an order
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
 *         description: Order cancelled
 *       400:
 *         description: Cannot cancel in current status
 */
router.put('/:id/cancel', authenticate, sensitiveLimiter, orderController.cancelOrder);

export default router;
