import { Router } from 'express';
import * as recipeController from '../controllers/recipe.controller';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import { createRecipeSchema, updateRecipeSchema } from '../validators/schemas';

const router = Router();

/**
 * @swagger
 * /recipes:
 *   get:
 *     tags: [Recipes]
 *     summary: Get all recipes
 *     responses:
 *       200:
 *         description: All recipes
 */
router.get('/', recipeController.getRecipes);

/**
 * @swagger
 * /recipes/by-product/{productId}:
 *   get:
 *     tags: [Recipes]
 *     summary: Get recipe suggestions for a product (Value Addition)
 *     description: Returns recipes that can be made with the specified product
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Related recipes
 */
router.get('/by-product/:productId', recipeController.getRecipesByProduct);

/**
 * @swagger
 * /recipes/{id}:
 *   get:
 *     tags: [Recipes]
 *     summary: Get recipe by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Recipe details
 */
router.get('/:id', recipeController.getRecipeById);

/**
 * @swagger
 * /recipes:
 *   post:
 *     tags: [Recipes]
 *     summary: Create a recipe (Admin)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title_en, title_si]
 *             properties:
 *               title_en:
 *                 type: string
 *                 example: "Eggplant Curry"
 *               title_si:
 *                 type: string
 *                 example: "වම්බටු කරිය"
 *               ingredients:
 *                 type: array
 *                 items:
 *                   type: string
 *               steps_en:
 *                 type: array
 *                 items:
 *                   type: string
 *               steps_si:
 *                 type: array
 *                 items:
 *                   type: string
 *               relatedProducts:
 *                 type: array
 *                 items:
 *                   type: string
 *               cookingTime:
 *                 type: string
 *               servings:
 *                 type: number
 *     responses:
 *       201:
 *         description: Recipe created
 */
router.post('/', authenticate, requireAdmin, validateSchema(createRecipeSchema), recipeController.createRecipe);

/**
 * @swagger
 * /recipes/{id}:
 *   put:
 *     tags: [Recipes]
 *     summary: Update a recipe (Admin)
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
 *         description: Recipe updated
 */
router.put('/:id', authenticate, requireAdmin, validateSchema(updateRecipeSchema), recipeController.updateRecipe);

/**
 * @swagger
 * /recipes/{id}:
 *   delete:
 *     tags: [Recipes]
 *     summary: Delete a recipe (Admin)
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
 *         description: Recipe deleted
 */
router.delete('/:id', authenticate, requireAdmin, recipeController.deleteRecipe);

export default router;
