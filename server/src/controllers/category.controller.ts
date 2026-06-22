import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now } from '../utils/helpers';
import logger from '../config/logger';

// Fields allowed in category updates (whitelist approach)
const ALLOWED_CATEGORY_FIELDS = ['name_en', 'name_si', 'description_en', 'description_si', 'icon', 'image', 'sortOrder'];

/**
 * @description Get all categories
 */
export const getCategories = async (_req: Request, res: Response): Promise<void> => {
    try {
        const snapshot = await db.collection(COLLECTIONS.CATEGORIES)
            .where('isActive', '==', true)
            .get();

        const categories = snapshot.docs.map((doc: admin.firestore.QueryDocumentSnapshot) => ({ id: doc.id, ...doc.data() }));
        categories.sort((a: Record<string, unknown>, b: Record<string, unknown>) =>
            (a.sortOrder as number) - (b.sortOrder as number)
        );

        sendSuccess(res, categories, 'Categories retrieved');
    } catch (error) {
        logger.error('Category: Get categories error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get categories', 500);
    }
};

/**
 * @description Get a single category by ID
 */
export const getCategoryById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const doc = await db.collection(COLLECTIONS.CATEGORIES).doc(id).get();

        if (!doc.exists) {
            sendError(res, 'Category not found', 404);
            return;
        }

        sendSuccess(res, { id: doc.id, ...doc.data() }, 'Category retrieved');
    } catch (error) {
        logger.error('Category: Get category error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get category', 500);
    }
};

/**
 * @description Create a new category (Admin)
 */
export const createCategory = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name_en, name_si, description_en, description_si, icon, image, sortOrder } = req.body;
        const id = generateId();
        const timestamp = now();

        const category = {
            id,
            name_en,
            name_si,
            description_en: description_en || '',
            description_si: description_si || '',
            icon: icon || '🥬',
            image: image || '',
            sortOrder: sortOrder || 0,
            isActive: true,
            createdAt: timestamp,
            updatedAt: timestamp,
        };

        await db.collection(COLLECTIONS.CATEGORIES).doc(id).set(category);
        sendSuccess(res, category, 'Category created', 201);
    } catch (error) {
        logger.error('Category: Create category error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to create category', 500);
    }
};

/**
 * @description Update a category (Admin - whitelisted fields only)
 */
export const updateCategory = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        // Existence check
        const doc = await db.collection(COLLECTIONS.CATEGORIES).doc(id).get();
        if (!doc.exists) {
            sendError(res, 'Category not found', 404);
            return;
        }

        // Only pick whitelisted fields
        const updates: Record<string, unknown> = { updatedAt: now() };
        for (const field of ALLOWED_CATEGORY_FIELDS) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length <= 1) {
            sendError(res, 'No valid fields to update', 400);
            return;
        }

        await db.collection(COLLECTIONS.CATEGORIES).doc(id).update(updates);
        const updated = await db.collection(COLLECTIONS.CATEGORIES).doc(id).get();

        sendSuccess(res, { id: updated.id, ...updated.data() }, 'Category updated');
    } catch (error) {
        logger.error('Category: Update category error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to update category', 500);
    }
};

/**
 * @description Delete a category (soft delete - Admin)
 */
export const deleteCategory = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        // Existence check
        const doc = await db.collection(COLLECTIONS.CATEGORIES).doc(id).get();
        if (!doc.exists) {
            sendError(res, 'Category not found', 404);
            return;
        }

        await db.collection(COLLECTIONS.CATEGORIES).doc(id).update({
            isActive: false,
            updatedAt: now(),
        });
        sendSuccess(res, null, 'Category deleted');
    } catch (error) {
        logger.error('Category: Delete category error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to delete category', 500);
    }
};
