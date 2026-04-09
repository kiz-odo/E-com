import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

/**
 * @swagger
 * /admin/dashboard:
 *   get:
 *     tags: [Admin]
 *     summary: Get admin dashboard summary
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard with total products, users, orders, today's stats, low stock alerts
 */
router.get('/dashboard', authenticate, requireAdmin, adminController.getDashboardSummary);

/**
 * @swagger
 * /admin/analytics:
 *   get:
 *     tags: [Admin]
 *     summary: Get sales analytics (daily/weekly/monthly)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [daily, weekly, monthly]
 *           default: daily
 *     responses:
 *       200:
 *         description: Sales analytics with top products and revenue breakdown
 */
router.get('/analytics', authenticate, requireAdmin, adminController.getAnalytics);

/**
 * @swagger
 * /admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: Get all registered users
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [customer, admin, driver]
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
 *         description: User list with pagination
 */
router.get('/users', authenticate, requireAdmin, adminController.getUsers);

/**
 * @swagger
 * /admin/invoice/{orderId}:
 *   get:
 *     tags: [Admin]
 *     summary: Generate invoice for an order
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Invoice data (ready for PDF generation)
 */
router.get('/invoice/:orderId', authenticate, requireAdmin, adminController.generateInvoice);

/**
 * @swagger
 * /admin/users/{userId}/role:
 *   put:
 *     tags: [Admin]
 *     summary: Update a user's role
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [role]
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [customer, admin, driver]
 *     responses:
 *       200:
 *         description: User role updated
 *       400:
 *         description: Invalid role or self-modification
 */
router.put('/users/:userId/role', authenticate, requireAdmin, adminController.updateUserRole);

/**
 * @swagger
 * /admin/users/{userId}/status:
 *   put:
 *     tags: [Admin]
 *     summary: Activate or deactivate a user
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [isActive]
 *             properties:
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: User status updated
 *       400:
 *         description: Cannot deactivate self
 */
router.put('/users/:userId/status', authenticate, requireAdmin, adminController.toggleUserActive);

export default router;
