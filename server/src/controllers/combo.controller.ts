import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now } from '../utils/helpers';
import type { ComboItem } from '../types';
import logger from '../config/logger';

type ProductDocData = Record<string, unknown>;

// Fields allowed in combo updates (whitelist approach)
const ALLOWED_COMBO_FIELDS = ['name_en', 'name_si', 'description_en', 'description_si', 'items', 'originalPrice', 'comboPrice', 'discount', 'image'];

/**
 * @description Get all combo deals
 */
export const getCombos = async (_req: Request, res: Response): Promise<void> => {
    try {
        const snapshot = await db.collection(COLLECTIONS.COMBOS)
            .where('isActive', '==', true)
            .get();

        const combos = snapshot.docs.map((doc: admin.firestore.QueryDocumentSnapshot) => ({ id: doc.id, ...doc.data() }));
        sendSuccess(res, combos, 'Combo deals retrieved');
    } catch (error) {
        logger.error('Combo: Get combos error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get combos', 500);
    }
};

/**
 * @description Get combo by ID
 */
export const getComboById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const doc = await db.collection(COLLECTIONS.COMBOS).doc(id).get();

        if (!doc.exists) {
            sendError(res, 'Combo not found', 404);
            return;
        }

        const comboData = doc.data()!;

        if (!comboData.isActive) {
            sendError(res, 'Combo is not available', 404);
            return;
        }

        // Batch-read all product documents at once instead of N+1 sequential reads
        const productIds = (comboData.items || []).map((item: ComboItem) => item.productId).filter(Boolean);
        const productRefs = productIds.map((pid: string) => db.collection(COLLECTIONS.PRODUCTS).doc(pid));
        const productDocs = productRefs.length > 0 ? await db.getAll(...productRefs) : [];

        const productMap = new Map<string, ProductDocData>();
        productDocs.forEach((pdoc: admin.firestore.DocumentSnapshot) => {
            if (pdoc.exists) {
                productMap.set(pdoc.id, { id: pdoc.id, ...pdoc.data() });
            }
        });

        const itemsWithDetails = (comboData.items || []).map((item: ComboItem) => ({
            ...item,
            product: productMap.get(item.productId) || null,
        }));

        sendSuccess(res, { ...comboData, itemsWithDetails }, 'Combo retrieved');
    } catch (error) {
        logger.error('Combo: Get combo by ID error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get combo', 500);
    }
};

/**
 * @description Create a combo deal (Admin)
 */
export const createCombo = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name_en, name_si, description_en, description_si, items, originalPrice, comboPrice, discount, image } = req.body;
        const id = generateId();
        const timestamp = now();

        const combo = {
            id,
            name_en,
            name_si,
            description_en: description_en || '',
            description_si: description_si || '',
            items: items || [],
            originalPrice: originalPrice || 0,
            comboPrice: comboPrice || 0,
            discount: discount || 0,
            image: image || '',
            isActive: true,
            createdAt: timestamp,
            updatedAt: timestamp,
        };

        await db.collection(COLLECTIONS.COMBOS).doc(id).set(combo);
        sendSuccess(res, combo, 'Combo created', 201);
    } catch (error) {
        logger.error('Combo: Create combo error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to create combo', 500);
    }
};

/**
 * @description Update a combo deal (Admin - whitelisted fields only)
 */
export const updateCombo = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        // Existence check
        const doc = await db.collection(COLLECTIONS.COMBOS).doc(id).get();
        if (!doc.exists) {
            sendError(res, 'Combo not found', 404);
            return;
        }

        // Only pick whitelisted fields
        const updates: Record<string, unknown> = { updatedAt: now() };
        for (const field of ALLOWED_COMBO_FIELDS) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length <= 1) {
            sendError(res, 'No valid fields to update', 400);
            return;
        }

        await db.collection(COLLECTIONS.COMBOS).doc(id).update(updates);
        const updated = await db.collection(COLLECTIONS.COMBOS).doc(id).get();

        sendSuccess(res, { id: updated.id, ...updated.data() }, 'Combo updated');
    } catch (error) {
        logger.error('Combo: Update combo error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to update combo', 500);
    }
};

/**
 * @description Delete a combo deal (Admin)
 */
export const deleteCombo = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        // Existence check
        const doc = await db.collection(COLLECTIONS.COMBOS).doc(id).get();
        if (!doc.exists) {
            sendError(res, 'Combo not found', 404);
            return;
        }

        await db.collection(COLLECTIONS.COMBOS).doc(id).update({
            isActive: false,
            updatedAt: now(),
        });
        sendSuccess(res, null, 'Combo deleted');
    } catch (error) {
        logger.error('Combo: Delete combo error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to delete combo', 500);
    }
};
