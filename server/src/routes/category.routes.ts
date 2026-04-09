import { Router } from 'express';
import * as categoryController from '../controllers/category.controller';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import { cacheMiddleware } from '../middleware/cache';
import { createCategorySchema } from '../validators/schemas';

const router = Router();

/**
 * @swagger
 * /categories:
 *   get:
 *     tags: [Categories]
 *     summary: Get all product categories
 *     responses:
 *       200:
 *         description: Categories retrieved
 */
router.get('/', cacheMiddleware(600), categoryController.getCategories);

/**
 * @swagger
 * /categories/{id}:
 *   get:
 *     tags: [Categories]
 *     summary: Get category by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Category details
 *       404:
 *         description: Category not found
 */
router.get('/:id', cacheMiddleware(600), categoryController.getCategoryById);

/**
 * @swagger
 * /categories:
 *   post:
 *     tags: [Categories]
 *     summary: Create a category (Admin)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name_en, name_si]
 *             properties:
 *               name_en:
 *                 type: string
 *                 example: Vegetables
 *               name_si:
 *                 type: string
 *                 example: එළවළු
 *               description_en:
 *                 type: string
 *               description_si:
 *                 type: string
 *               icon:
 *                 type: string
 *                 example: "🥬"
 *               image:
 *                 type: string
 *               sortOrder:
 *                 type: number
 *     responses:
 *       201:
 *         description: Category created
 */
router.post('/', authenticate, requireAdmin, validateSchema(createCategorySchema), categoryController.createCategory);

/**
 * @swagger
 * /categories/{id}:
 *   put:
 *     tags: [Categories]
 *     summary: Update a category (Admin)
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
 *               name_en:
 *                 type: string
 *               name_si:
 *                 type: string
 *               sortOrder:
 *                 type: number
 *     responses:
 *       200:
 *         description: Category updated
 */
router.put('/:id', authenticate, requireAdmin, categoryController.updateCategory);

/**
 * @swagger
 * /categories/{id}:
 *   delete:
 *     tags: [Categories]
 *     summary: Delete a category (Admin)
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
 *         description: Category deleted
 */
router.delete('/:id', authenticate, requireAdmin, categoryController.deleteCategory);

export default router;
