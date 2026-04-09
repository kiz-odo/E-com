import { Router } from 'express';
import * as loyaltyController from '../controllers/loyalty.controller';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { sensitiveLimiter } from '../middleware/rateLimiter';

const router = Router();

/**
 * @swagger
 * /loyalty/points:
 *   get:
 *     tags: [Loyalty]
 *     summary: Get loyalty points balance and history
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Points balance with transaction history
 */
router.get('/points', authenticate, loyaltyController.getPoints);

/**
 * @swagger
 * /loyalty/redeem:
 *   post:
 *     tags: [Loyalty]
 *     summary: Preview loyalty points redemption
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [points]
 *             properties:
 *               points:
 *                 type: number
 *                 example: 100
 *                 description: "1 point = Rs. 1 discount"
 *     responses:
 *       200:
 *         description: Redemption preview
 *       400:
 *         description: Insufficient points
 */
router.post('/redeem', authenticate, sensitiveLimiter, validateBody(['points']), loyaltyController.redeemPoints);

export default router;
