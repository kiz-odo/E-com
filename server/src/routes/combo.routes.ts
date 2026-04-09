import { Router } from 'express';
import * as comboController from '../controllers/combo.controller';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import { createComboSchema } from '../validators/schemas';

const router = Router();

/**
 * @swagger
 * /combos:
 *   get:
 *     tags: [Combos]
 *     summary: Get all active combo deals & bundles
 *     responses:
 *       200:
 *         description: Active combo deals (Soup Pack, Curry Pack, etc.)
 */
router.get('/', comboController.getCombos);

/**
 * @swagger
 * /combos/{id}:
 *   get:
 *     tags: [Combos]
 *     summary: Get combo details with product info
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Combo details with product information
 */
router.get('/:id', comboController.getComboById);

/**
 * @swagger
 * /combos:
 *   post:
 *     tags: [Combos]
 *     summary: Create a combo deal (Admin)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name_en, name_si, items, comboPrice]
 *             properties:
 *               name_en:
 *                 type: string
 *                 example: "Soup Pack"
 *               name_si:
 *                 type: string
 *                 example: "සුප් පැක්"
 *               description_en:
 *                 type: string
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     productId:
 *                       type: string
 *                     weight:
 *                       type: string
 *                     quantity:
 *                       type: number
 *               originalPrice:
 *                 type: number
 *               comboPrice:
 *                 type: number
 *               discount:
 *                 type: number
 *     responses:
 *       201:
 *         description: Combo created
 */
router.post('/', authenticate, requireAdmin, validateSchema(createComboSchema), comboController.createCombo);

/**
 * @swagger
 * /combos/{id}:
 *   put:
 *     tags: [Combos]
 *     summary: Update a combo deal (Admin)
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
 *         description: Combo updated
 */
router.put('/:id', authenticate, requireAdmin, comboController.updateCombo);

/**
 * @swagger
 * /combos/{id}:
 *   delete:
 *     tags: [Combos]
 *     summary: Delete a combo deal (Admin)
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
 *         description: Combo deleted
 */
router.delete('/:id', authenticate, requireAdmin, comboController.deleteCombo);

export default router;
