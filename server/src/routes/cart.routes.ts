import { Router } from 'express';
import * as cartController from '../controllers/cart.controller';
import { authenticate } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import { addToCartSchema, updateCartItemSchema } from '../validators/schemas';

const router = Router();

/**
 * @swagger
 * /cart:
 *   get:
 *     tags: [Cart]
 *     summary: Get current user's cart (persistent)
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Cart retrieved
 */
router.get('/', authenticate, cartController.getCart);

/**
 * @swagger
 * /cart/add:
 *   post:
 *     tags: [Cart]
 *     summary: Add item to cart
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productId, quantity, weight]
 *             properties:
 *               productId:
 *                 type: string
 *               quantity:
 *                 type: number
 *                 example: 2
 *               weight:
 *                 type: string
 *                 example: "500g"
 *     responses:
 *       200:
 *         description: Item added to cart
 */
router.post('/add', authenticate, validateSchema(addToCartSchema), cartController.addToCart);

/**
 * @swagger
 * /cart/update:
 *   put:
 *     tags: [Cart]
 *     summary: Update cart item quantity
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productId, quantity, weight]
 *             properties:
 *               productId:
 *                 type: string
 *               quantity:
 *                 type: number
 *               weight:
 *                 type: string
 *     responses:
 *       200:
 *         description: Cart updated
 */
router.put('/update', authenticate, validateSchema(updateCartItemSchema), cartController.updateCartItem);

/**
 * @swagger
 * /cart/remove/{productId}/{weight}:
 *   delete:
 *     tags: [Cart]
 *     summary: Remove item from cart
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: weight
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Item removed
 */
router.delete('/remove/:productId/:weight', authenticate, cartController.removeFromCart);

/**
 * @swagger
 * /cart/clear:
 *   delete:
 *     tags: [Cart]
 *     summary: Clear entire cart
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Cart cleared
 */
router.delete('/clear', authenticate, cartController.clearCart);

export default router;
