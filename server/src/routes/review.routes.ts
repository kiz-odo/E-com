import { Router } from 'express';
import * as reviewController from '../controllers/review.controller';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import { sensitiveLimiter } from '../middleware/rateLimiter';
import { createReviewSchema, moderateReviewSchema } from '../validators/schemas';

const router = Router();

/**
 * @swagger
 * /reviews:
 *   post:
 *     tags: [Reviews]
 *     summary: Submit a product review
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productId, rating]
 *             properties:
 *               productId:
 *                 type: string
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 example: 4
 *               comment:
 *                 type: string
 *                 example: "Very fresh vegetables!"
 *     responses:
 *       201:
 *         description: Review submitted (pending moderation)
 */
router.post('/', authenticate, sensitiveLimiter, validateSchema(createReviewSchema), reviewController.createReview);

/**
 * @swagger
 * /reviews/product/{productId}:
 *   get:
 *     tags: [Reviews]
 *     summary: Get approved reviews for a product
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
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
 *         description: Product reviews with average rating
 */
router.get('/product/:productId', reviewController.getProductReviews);

/**
 * @swagger
 * /reviews/all:
 *   get:
 *     tags: [Reviews]
 *     summary: Get all reviews for moderation (Admin)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected]
 *     responses:
 *       200:
 *         description: All reviews
 */
router.get('/all', authenticate, requireAdmin, reviewController.getAllReviews);

/**
 * @swagger
 * /reviews/{id}/moderate:
 *   put:
 *     tags: [Reviews]
 *     summary: Moderate a review (Admin - approve/reject)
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
 *                 enum: [approved, rejected]
 *     responses:
 *       200:
 *         description: Review moderated
 */
router.put('/:id/moderate', authenticate, requireAdmin, validateSchema(moderateReviewSchema), reviewController.moderateReview);

export default router;
