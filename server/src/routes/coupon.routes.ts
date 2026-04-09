import { Router } from 'express';
import * as couponController from '../controllers/coupon.controller';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import { createCouponSchema, validateCouponSchema } from '../validators/schemas';

const router = Router();

/**
 * @swagger
 * /coupons/active:
 *   get:
 *     tags: [Coupons]
 *     summary: Get all active coupons (customer-facing)
 *     responses:
 *       200:
 *         description: Active coupons retrieved
 */
router.get('/active', couponController.getActiveCoupons);

/**
 * @swagger
 * /coupons/validate:
 *   post:
 *     tags: [Coupons]
 *     summary: Validate and calculate coupon discount
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, orderAmount]
 *             properties:
 *               code:
 *                 type: string
 *               orderAmount:
 *                 type: number
 *               categoryIds:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Coupon validated
 */
router.post('/validate', authenticate, validateSchema(validateCouponSchema), couponController.validateCoupon);

/**
 * @swagger
 * /coupons:
 *   get:
 *     tags: [Coupons]
 *     summary: Get all coupons (Admin)
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: All coupons
 */
router.get('/', authenticate, requireAdmin, couponController.getCoupons);

/**
 * @swagger
 * /coupons:
 *   post:
 *     tags: [Coupons]
 *     summary: Create a new coupon (Admin)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, description_en, description_si, type, value, validFrom, validUntil]
 *             properties:
 *               code:
 *                 type: string
 *               description_en:
 *                 type: string
 *               description_si:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [percentage, fixed]
 *               value:
 *                 type: number
 *               minOrderAmount:
 *                 type: number
 *                 default: 0
 *               maxDiscount:
 *                 type: number
 *               usageLimit:
 *                 type: number
 *                 default: 0
 *               perUserLimit:
 *                 type: number
 *                 default: 0
 *               validFrom:
 *                 type: string
 *                 format: date-time
 *               validUntil:
 *                 type: string
 *                 format: date-time
 *               applicableCategories:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Coupon created
 */
router.post(
    '/',
    authenticate,
    requireAdmin,
    validateSchema(createCouponSchema),
    couponController.createCoupon
);

/**
 * @swagger
 * /coupons/{id}/deactivate:
 *   put:
 *     tags: [Coupons]
 *     summary: Deactivate a coupon (Admin)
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
 *         description: Coupon deactivated
 */
router.put('/:id/deactivate', authenticate, requireAdmin, couponController.deactivateCoupon);

export default router;
