import { Router } from 'express';
import * as driverController from '../controllers/driver.controller';
import { authenticate, requireDriver } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

/**
 * @swagger
 * /driver/deliveries:
 *   get:
 *     tags: [Driver]
 *     summary: Get deliveries assigned to driver
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [confirmed, processing, out_for_delivery, delivered]
 *     responses:
 *       200:
 *         description: Assigned deliveries
 */
router.get('/deliveries', authenticate, requireDriver, driverController.getMyDeliveries);

/**
 * @swagger
 * /driver/deliveries/{id}/status:
 *   put:
 *     tags: [Driver]
 *     summary: Update delivery status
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
 *                 enum: [out_for_delivery, delivered]
 *     responses:
 *       200:
 *         description: Delivery status updated
 */
router.put('/deliveries/:id/status', authenticate, requireDriver, validateBody(['status']), driverController.updateDeliveryStatus);

/**
 * @swagger
 * /driver/location:
 *   put:
 *     tags: [Driver]
 *     summary: Push the driver's live GPS location to active deliveries
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [lat, lng]
 *             properties:
 *               lat:
 *                 type: number
 *                 example: 6.9271
 *               lng:
 *                 type: number
 *                 example: 79.8612
 *     responses:
 *       200:
 *         description: Location pushed to in-flight deliveries
 */
router.put('/location', authenticate, requireDriver, validateBody(['lat', 'lng']), driverController.updateLocation);

/**
 * @swagger
 * /driver/today-route:
 *   get:
 *     tags: [Driver]
 *     summary: Get today's delivery route with addresses
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Today's delivery stops sorted by time slot
 */
router.get('/today-route', authenticate, requireDriver, driverController.getTodayRoute);

export default router;
