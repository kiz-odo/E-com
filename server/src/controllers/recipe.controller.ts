import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now } from '../utils/helpers';
import logger from '../config/logger';

// Fields allowed in recipe updates (whitelist approach)
const ALLOWED_RECIPE_FIELDS = ['title_en', 'title_si', 'ingredients', 'steps_en', 'steps_si', 'image', 'relatedProducts', 'cookingTime', 'servings'];

/**
 * @description Get all recipes
 */
export const getRecipes = async (_req: Request, res: Response): Promise<void> => {
    try {
        const snapshot = await db.collection(COLLECTIONS.RECIPES)
            .where('isActive', '!=', false)
            .get();
        const recipes = snapshot.docs.map((doc: admin.firestore.QueryDocumentSnapshot) => ({ id: doc.id, ...doc.data() }));
        sendSuccess(res, recipes, 'Recipes retrieved');
    } catch (error) {
        logger.error('Recipe: Get recipes error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get recipes', 500);
    }
};

/**
 * @description Get recipe by ID
 */
export const getRecipeById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const doc = await db.collection(COLLECTIONS.RECIPES).doc(id).get();

        if (!doc.exists) {
            sendError(res, 'Recipe not found', 404);
            return;
        }

        sendSuccess(res, { id: doc.id, ...doc.data() }, 'Recipe retrieved');
    } catch (error) {
        logger.error('Recipe: Get recipe by ID error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get recipe', 500);
    }
};

/**
 * @description Get recipes by product (value addition - recipe suggestions)
 */
export const getRecipesByProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const { productId } = req.params;

        if (!productId || typeof productId !== 'string') {
            sendError(res, 'Valid productId is required', 400);
            return;
        }

        const snapshot = await db.collection(COLLECTIONS.RECIPES)
            .where('relatedProducts', 'array-contains', productId)
            .get();

        const recipes = snapshot.docs
            .map((doc: admin.firestore.QueryDocumentSnapshot) => ({ id: doc.id, ...doc.data() }));

        sendSuccess(res, recipes, `Found ${recipes.length} recipes for this product`);
    } catch (error) {
        logger.error('Recipe: Get recipes by product error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get recipes', 500);
    }
};

/**
 * @description Create a recipe (Admin)
 */
export const createRecipe = async (req: Request, res: Response): Promise<void> => {
    try {
        const { title_en, title_si, ingredients, steps_en, steps_si, image, relatedProducts, cookingTime, servings } = req.body;
        const id = generateId();
        const timestamp = now();

        const recipe = {
            id,
            title_en,
            title_si,
            ingredients: ingredients || [],
            steps_en: steps_en || [],
            steps_si: steps_si || [],
            image: image || '',
            relatedProducts: relatedProducts || [],
            cookingTime: cookingTime || '30 min',
            servings: servings || 4,
            createdAt: timestamp,
            updatedAt: timestamp,
        };

        await db.collection(COLLECTIONS.RECIPES).doc(id).set(recipe);
        sendSuccess(res, recipe, 'Recipe created', 201);
    } catch (error) {
        logger.error('Recipe: Create recipe error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to create recipe', 500);
    }
};

/**
 * @description Update a recipe (Admin - whitelisted fields only)
 */
export const updateRecipe = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        // Existence check
        const doc = await db.collection(COLLECTIONS.RECIPES).doc(id).get();
        if (!doc.exists) {
            sendError(res, 'Recipe not found', 404);
            return;
        }

        // Only pick whitelisted fields
        const updates: Record<string, unknown> = { updatedAt: now() };
        for (const field of ALLOWED_RECIPE_FIELDS) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length <= 1) {
            sendError(res, 'No valid fields to update', 400);
            return;
        }

        await db.collection(COLLECTIONS.RECIPES).doc(id).update(updates);
        const updated = await db.collection(COLLECTIONS.RECIPES).doc(id).get();

        sendSuccess(res, { id: updated.id, ...updated.data() }, 'Recipe updated');
    } catch (error) {
        logger.error('Recipe: Update recipe error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to update recipe', 500);
    }
};

/**
 * @description Delete a recipe (Admin)
 */
export const deleteRecipe = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        // Existence check
        const doc = await db.collection(COLLECTIONS.RECIPES).doc(id).get();
        if (!doc.exists) {
            sendError(res, 'Recipe not found', 404);
            return;
        }

        await db.collection(COLLECTIONS.RECIPES).doc(id).update({
            isActive: false,
            updatedAt: now(),
        });
        sendSuccess(res, null, 'Recipe deleted');
    } catch (error) {
        logger.error('Recipe: Delete recipe error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to delete recipe', 500);
    }
};
