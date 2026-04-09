import { Router } from 'express';
import * as deliveryController from '../controllers/delivery.controller';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import {
	validateDeliveryAreaSchema,
	calculateDeliveryFeeSchema,
	updateDeliverySettingsSchema,
} from '../validators/schemas';

const router = Router();

/**
 * @swagger
 * /delivery/validate-area:
 *   post:
 *     tags: [Delivery]
 *     summary: Validate if delivery area is covered
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               postalCode:
 *                 type: string
 *                 example: "00100"
 *               city:
 *                 type: string
 *                 example: Colombo
 *     responses:
 *       200:
 *         description: Delivery availability check result
 */
router.post('/validate-area', validateSchema(validateDeliveryAreaSchema), deliveryController.validateDeliveryArea);

/**
 * @swagger
 * /delivery/slots:
 *   get:
 *     tags: [Delivery]
 *     summary: Get available delivery time slots
 *     parameters:
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date for slots (default today)
 *     responses:
 *       200:
 *         description: Available delivery slots (Morning/Afternoon/Evening)
 */
router.get('/slots', deliveryController.getDeliverySlots);

/**
 * @swagger
 * /delivery/areas:
 *   get:
 *     tags: [Delivery]
 *     summary: Get all delivery areas (Admin)
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: All delivery areas
 */
router.get('/areas', authenticate, requireAdmin, deliveryController.getDeliveryAreas);

/**
 * @swagger
 * /delivery/calculate-fee:
 *   post:
 *     tags: [Delivery]
 *     summary: Calculate delivery fee
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [subtotal]
 *             properties:
 *               subtotal:
 *                 type: number
 *                 example: 2500
 *               postalCode:
 *                 type: string
 *     responses:
 *       200:
 *         description: Delivery fee calculated (free over Rs. 3000)
 */
router.post('/calculate-fee', validateSchema(calculateDeliveryFeeSchema), deliveryController.calculateDeliveryFee);

/**
 * @swagger
 * /delivery/settings:
 *   get:
 *     tags: [Delivery]
 *     summary: Get delivery configurations
 *     responses:
 *       200:
 *         description: Global delivery settings overrides
 */
router.get('/settings', deliveryController.getDeliverySettings);

/**
 * @swagger
 * /delivery/settings:
 *   put:
 *     tags: [Delivery]
 *     summary: Update delivery configurations (Admin)
 *     security:
 *       - BearerAuth: []
 */
router.put('/settings', authenticate, requireAdmin, validateSchema(updateDeliverySettingsSchema), deliveryController.updateDeliverySettings);

export default router;
