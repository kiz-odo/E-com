import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

/**
 * @swagger
 * /analytics/revenue:
 *   get:
 *     tags: [Analytics]
 *     summary: Get revenue analytics with trends
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [daily, weekly, monthly]
 *           default: daily
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 30
 *     responses:
 *       200:
 *         description: Revenue trends, payment method breakdown, growth rate
 */
router.get('/revenue', authenticate, requireAdmin, analyticsController.getRevenueAnalytics);

/**
 * @swagger
 * /analytics/customers:
 *   get:
 *     tags: [Analytics]
 *     summary: Get customer analytics
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Customer retention, CLV, top customers, new user trends
 */
router.get('/customers', authenticate, requireAdmin, analyticsController.getCustomerAnalytics);

/**
 * @swagger
 * /analytics/products:
 *   get:
 *     tags: [Analytics]
 *     summary: Get product performance analytics
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Top/bottom sellers, category breakdown, stock analytics
 */
router.get('/products', authenticate, requireAdmin, analyticsController.getProductAnalytics);

/**
 * @swagger
 * /analytics/delivery:
 *   get:
 *     tags: [Analytics]
 *     summary: Get delivery analytics
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Delivery slots, city breakdown, driver performance
 */
router.get('/delivery', authenticate, requireAdmin, analyticsController.getDeliveryAnalytics);

/**
 * @swagger
 * /analytics/financial:
 *   get:
 *     tags: [Analytics]
 *     summary: Get financial summary
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Revenue, loyalty points, cancellation rate, pending payments
 */
router.get('/financial', authenticate, requireAdmin, analyticsController.getFinancialSummary);

export default router;
