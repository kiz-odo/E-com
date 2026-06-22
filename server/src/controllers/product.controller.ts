import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now, buildSearchTerms, paginate } from '../utils/helpers';
import { Product, CreateProductDTO } from '../types/product.types';
import { uploadFile } from '../services/storage.service';
import { normalizeProductWeightOptions } from '../utils/productWeights';
import logger from '../config/logger';

// Fields allowed in product updates (whitelist approach)
const ALLOWED_PRODUCT_FIELDS = [
    'name_en', 'name_si', 'description_en', 'description_si',
    'categoryId', 'type', 'basePrice', 'weightOptions',
    'stock', 'badges', 'images', 'isActive',
];

/**
 * @description Get all products with filtering and search
 */
export const getProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        const {
            page = '1',
            limit = '12',
            category,
            type,
            minPrice,
            maxPrice,
            badge,
            search,
            sortBy = 'createdAt',
            sortOrder = 'desc',
        } = req.query;

        let query: admin.firestore.Query = db.collection(COLLECTIONS.PRODUCTS)
            .where('isActive', '==', true);

        if (category) {
            query = query.where('categoryId', '==', category);
        }
        if (type && (type === 'organic' || type === 'normal')) {
            query = query.where('type', '==', type);
        }

        const snapshot = await query.get();
        let products = snapshot.docs.map((doc) => {
            const data = doc.data() as Product;
            return {
                ...data,
                id: doc.id,
                weightOptions: normalizeProductWeightOptions({
                    categoryId: data.categoryId,
                    basePrice: data.basePrice,
                    weightOptions: data.weightOptions,
                }),
            };
        }) as Product[];

        // Filter by price range (client-side — Firestore limitation with multi-field queries)
        if (minPrice) {
            const min = Number(minPrice);
            if (!isNaN(min)) products = products.filter(p => p.basePrice >= min);
        }
        if (maxPrice) {
            const max = Number(maxPrice);
            if (!isNaN(max)) products = products.filter(p => p.basePrice <= max);
        }

        // Filter by badge
        if (badge) {
            products = products.filter(p => p.badges.includes(badge as string));
        }

        // Bilingual search (Sinhala + English)
        if (search) {
            const searchLower = (search as string).toLowerCase();
            products = products.filter(p =>
                p.searchTerms?.some(term => term.includes(searchLower)) ||
                p.name_en.toLowerCase().includes(searchLower) ||
                p.name_si.includes(search as string)
            );
        }

        // Sort
        products.sort((a: Product, b: Product) => {
            const order = sortOrder === 'asc' ? 1 : -1;
            if (sortBy === 'price') return (a.basePrice - b.basePrice) * order;
            if (sortBy === 'name') return a.name_en.localeCompare(b.name_en) * order;
            return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * order;
        });

        // Paginate
        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = Math.min(parseInt(limit as string, 10) || 12, 100);
        const result = paginate(products, pageNum, limitNum);

        sendSuccess(res, result.data, 'Products retrieved', 200, {
            page: pageNum,
            limit: limitNum,
            total: result.total,
            totalPages: result.totalPages,
        });
    } catch (error: unknown) {
        logger.error('Product: Get products error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get products', 500);
    }
};

/**
 * @description Get a single product by ID
 */
export const getProductById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const doc = await db.collection(COLLECTIONS.PRODUCTS).doc(id).get();

        if (!doc.exists) {
            sendError(res, 'Product not found', 404);
            return;
        }

        const productData = doc.data() as Product;
        const product = {
            ...productData,
            id: doc.id,
            weightOptions: normalizeProductWeightOptions({
                categoryId: productData.categoryId,
                basePrice: productData.basePrice,
                weightOptions: productData.weightOptions,
            }),
        };

        sendSuccess(res, product, 'Product retrieved');
    } catch (error: unknown) {
        logger.error('Product: Get product by ID error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to get product', 500);
    }
};

/**
 * @description Search products (bilingual)
 */
export const searchProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        const { q } = req.query;

        if (!q || typeof q !== 'string' || q.trim().length === 0) {
            sendError(res, 'Search query is required', 400);
            return;
        }

        const searchQuery = q.toLowerCase().trim();
        const snapshot = await db.collection(COLLECTIONS.PRODUCTS)
            .where('isActive', '==', true)
            .get();

        let products = snapshot.docs.map((doc) => {
            const data = doc.data() as Product;
            return {
                ...data,
                id: doc.id,
                weightOptions: normalizeProductWeightOptions({
                    categoryId: data.categoryId,
                    basePrice: data.basePrice,
                    weightOptions: data.weightOptions,
                }),
            };
        }) as Product[];

        products = products.filter(p =>
            p.name_en.toLowerCase().includes(searchQuery) ||
            p.name_si.includes(q as string) ||
            p.searchTerms?.some(term => term.includes(searchQuery)) ||
            p.description_en?.toLowerCase().includes(searchQuery) ||
            p.description_si?.includes(q as string)
        );

        sendSuccess(res, products, `Found ${products.length} products`);
    } catch (error: unknown) {
        logger.error('Product: Search products error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Search failed', 500);
    }
};

/**
 * @description Create a new product (Admin)
 */
export const createProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const productData: CreateProductDTO = req.body;

        if (!productData.name_en || !productData.name_si || !productData.categoryId) {
            sendError(res, 'name_en, name_si, and categoryId are required', 400);
            return;
        }

        if (productData.basePrice !== undefined && (typeof productData.basePrice !== 'number' || productData.basePrice < 0)) {
            sendError(res, 'basePrice must be a non-negative number', 400);
            return;
        }

        const id = generateId();
        const timestamp = now();
        const basePrice = productData.basePrice || 0;
        const normalizedWeightOptions = normalizeProductWeightOptions({
            categoryId: productData.categoryId,
            basePrice,
            weightOptions: productData.weightOptions,
        });

        const product: Product = {
            id,
            ...productData,
            basePrice,
            weightOptions: normalizedWeightOptions,
            stock: productData.stock || 0,
            badges: productData.badges || [],
            images: productData.images || [],
            isActive: true,
            searchTerms: buildSearchTerms(productData.name_en, productData.name_si, productData.description_en),
            createdAt: timestamp,
            updatedAt: timestamp,
        };

        await db.collection(COLLECTIONS.PRODUCTS).doc(id).set(product);
        sendSuccess(res, product, 'Product created', 201);
    } catch (error: unknown) {
        logger.error('Product: Create product error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to create product', 500);
    }
};

/**
 * @description Upload product image and return hosted URL (Admin)
 */
export const uploadProductImage = async (req: Request, res: Response): Promise<void> => {
    try {
        const requestWithFile = req as Request & { file?: Express.Multer.File };
        const file = requestWithFile.file;

        if (!file) {
            sendError(res, 'Image file is required', 400);
            return;
        }

        const uploadResult = await uploadFile(file.buffer, {
            folder: 'products/uploads',
            contentType: file.mimetype,
            metadata: {
                uploadedBy: req.user?.uid || 'unknown',
                originalName: file.originalname,
            },
            public: true,
        });

        if (!uploadResult.success || !uploadResult.url) {
            sendError(res, uploadResult.error || 'Failed to upload image', 500);
            return;
        }

        sendSuccess(res, {
            url: uploadResult.url,
            path: uploadResult.path,
        }, 'Image uploaded successfully');
    } catch (error: unknown) {
        logger.error('Product: Upload product image error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to upload product image', 500);
    }
};

/**
 * @description Update a product (Admin)
 */
export const updateProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const doc = await db.collection(COLLECTIONS.PRODUCTS).doc(id).get();

        if (!doc.exists) {
            sendError(res, 'Product not found', 404);
            return;
        }

        const updates: Record<string, unknown> = { updatedAt: now() };

        // Only pick whitelisted fields
        for (const field of ALLOWED_PRODUCT_FIELDS) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length <= 1) {
            sendError(res, 'No valid fields to update', 400);
            return;
        }
        const existing = doc.data() as Product;

        // Rebuild search terms if name changed
        if (updates.name_en || updates.name_si) {
            const nextNameEn = typeof updates.name_en === 'string' ? updates.name_en : existing.name_en;
            const nextNameSi = typeof updates.name_si === 'string' ? updates.name_si : existing.name_si;
            const nextDescriptionEn = typeof updates.description_en === 'string'
                ? updates.description_en
                : existing.description_en;
            updates.searchTerms = buildSearchTerms(
                nextNameEn,
                nextNameSi,
                nextDescriptionEn,
            );
        }

        const nextCategoryId = typeof updates.categoryId === 'string'
            ? updates.categoryId
            : existing.categoryId;
        const nextBasePrice = typeof updates.basePrice === 'number'
            ? updates.basePrice
            : existing.basePrice;
        const nextWeightOptions = updates.weightOptions !== undefined
            ? updates.weightOptions
            : existing.weightOptions;

        updates.weightOptions = normalizeProductWeightOptions({
            categoryId: nextCategoryId,
            basePrice: nextBasePrice,
            weightOptions: nextWeightOptions,
        });

        await db.collection(COLLECTIONS.PRODUCTS).doc(id).update(updates);
        const updated = await db.collection(COLLECTIONS.PRODUCTS).doc(id).get();

        sendSuccess(res, { id: updated.id, ...updated.data() }, 'Product updated');
    } catch (error: unknown) {
        logger.error('Product: Update product error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to update product', 500);
    }
};

/**
 * @description Delete a product (soft delete - Admin)
 */
export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const doc = await db.collection(COLLECTIONS.PRODUCTS).doc(id).get();

        if (!doc.exists) {
            sendError(res, 'Product not found', 404);
            return;
        }

        await db.collection(COLLECTIONS.PRODUCTS).doc(id).update({
            isActive: false,
            updatedAt: now(),
        });

        sendSuccess(res, null, 'Product deleted');
    } catch (error: unknown) {
        logger.error('Product: Delete product error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to delete product', 500);
    }
};

/**
 * @description Update product stock (Admin - Inline editing)
 * Validates that stock and basePrice are positive numbers.
 */
export const updateStock = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { stock, basePrice } = req.body;

        // Type validation
        if (stock !== undefined) {
            if (typeof stock !== 'number' || stock < 0 || !Number.isFinite(stock)) {
                sendError(res, 'stock must be a non-negative number', 400);
                return;
            }
        }
        if (basePrice !== undefined) {
            if (typeof basePrice !== 'number' || basePrice < 0 || !Number.isFinite(basePrice)) {
                sendError(res, 'basePrice must be a non-negative number', 400);
                return;
            }
        }

        if (stock === undefined && basePrice === undefined) {
            sendError(res, 'Provide stock or basePrice to update', 400);
            return;
        }

        const doc = await db.collection(COLLECTIONS.PRODUCTS).doc(id).get();
        if (!doc.exists) {
            sendError(res, 'Product not found', 404);
            return;
        }

        const updates: { updatedAt: string; stock?: number; basePrice?: number } = { updatedAt: now() };
        if (stock !== undefined) updates.stock = stock;
        if (basePrice !== undefined) updates.basePrice = basePrice;

        await db.collection(COLLECTIONS.PRODUCTS).doc(id).update(updates);
        const updated = await db.collection(COLLECTIONS.PRODUCTS).doc(id).get();

        sendSuccess(res, { id: updated.id, ...updated.data() }, 'Stock updated');
    } catch (error: unknown) {
        logger.error('Product: Update stock/price error', { error: error instanceof Error ? error.message : 'Unknown error' });
        sendError(res, 'Failed to update stock', 500);
    }
};
