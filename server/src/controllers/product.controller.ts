import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now, buildSearchTerms, paginate } from '../utils/helpers';
import { Product, CreateProductDTO } from '../types/product.types';
import { uploadFile } from '../services/storage.service';
import { parseCsv } from '../utils/csv';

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
        let products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Product[];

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

        sendSuccess(res, { id: doc.id, ...doc.data() }, 'Product retrieved');
    } catch (error: unknown) {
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

        let products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Product[];

        products = products.filter(p =>
            p.name_en.toLowerCase().includes(searchQuery) ||
            p.name_si.includes(q as string) ||
            p.searchTerms?.some(term => term.includes(searchQuery)) ||
            p.description_en?.toLowerCase().includes(searchQuery) ||
            p.description_si?.includes(q as string)
        );

        sendSuccess(res, products, `Found ${products.length} products`);
    } catch (error: unknown) {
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

        const product: Product = {
            id,
            ...productData,
            basePrice: productData.basePrice || 0,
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
        // Rebuild search terms if name changed
        if (updates.name_en || updates.name_si) {
            const existing = doc.data() as Product;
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

        await db.collection(COLLECTIONS.PRODUCTS).doc(id).update(updates);
        const updated = await db.collection(COLLECTIONS.PRODUCTS).doc(id).get();

        sendSuccess(res, { id: updated.id, ...updated.data() }, 'Product updated');
    } catch (error: unknown) {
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
        sendError(res, 'Failed to update stock', 500);
    }
};

// Maximum rows accepted per bulk import (Firestore batch limit is 500 writes).
const MAX_BULK_ROWS = 500;

/**
 * Coerce a single CSV/JSON row into a validated product payload.
 * Returns either a product object or an error string describing the problem.
 */
function rowToProduct(row: Record<string, unknown>): { product?: CreateProductDTO; error?: string } {
    const name_en = String(row.name_en ?? '').trim();
    const name_si = String(row.name_si ?? '').trim();
    const categoryId = String(row.categoryId ?? '').trim();

    if (!name_en) return { error: 'name_en is required' };
    if (!name_si) return { error: 'name_si is required' };
    if (!categoryId) return { error: 'categoryId is required' };

    const basePrice = Number(row.basePrice ?? 0);
    if (!Number.isFinite(basePrice) || basePrice < 0) {
        return { error: 'basePrice must be a non-negative number' };
    }

    const stock = Number(row.stock ?? 0);
    if (!Number.isFinite(stock) || stock < 0) {
        return { error: 'stock must be a non-negative number' };
    }

    const type = String(row.type ?? 'normal').trim() === 'organic' ? 'organic' : 'normal';

    // Pipe-separated lists in CSV: "badge1|badge2"
    const toList = (value: unknown): string[] =>
        String(value ?? '')
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean);

    const badges = Array.isArray(row.badges) ? row.badges.map(String) : toList(row.badges);
    const images = Array.isArray(row.images) ? row.images.map(String) : toList(row.images);

    return {
        product: {
            name_en,
            name_si,
            description_en: String(row.description_en ?? '').trim(),
            description_si: String(row.description_si ?? '').trim(),
            categoryId,
            type,
            basePrice,
            stock,
            weightOptions: [],
            badges,
            images,
        },
    };
}

/**
 * @description Bulk import products from CSV text or a JSON array (Admin).
 * Body may contain either `csv` (raw CSV string) or `products` (array of rows).
 * Validates every row, then writes all valid products in a single atomic batch.
 * If any row is invalid the entire import is rejected (all-or-nothing).
 */
export const bulkImportProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        let rows: Record<string, unknown>[];

        if (typeof req.body?.csv === 'string' && req.body.csv.trim()) {
            rows = parseCsv(req.body.csv);
        } else if (Array.isArray(req.body?.products)) {
            rows = req.body.products;
        } else {
            sendError(res, 'Provide a non-empty `csv` string or `products` array', 400);
            return;
        }

        if (rows.length === 0) {
            sendError(res, 'No product rows found to import', 400);
            return;
        }

        if (rows.length > MAX_BULK_ROWS) {
            sendError(res, `Too many rows: ${rows.length}. Maximum ${MAX_BULK_ROWS} per import`, 400);
            return;
        }

        const errors: { row: number; error: string }[] = [];
        const products: Product[] = [];
        const timestamp = now();

        rows.forEach((row, index) => {
            const { product, error } = rowToProduct(row);
            if (error || !product) {
                errors.push({ row: index + 1, error: error || 'Invalid row' });
                return;
            }
            const id = generateId();
            products.push({
                id,
                ...product,
                badges: product.badges || [],
                images: product.images || [],
                isActive: true,
                searchTerms: buildSearchTerms(product.name_en, product.name_si, product.description_en),
                createdAt: timestamp,
                updatedAt: timestamp,
            });
        });

        // All-or-nothing: reject the whole import if any row failed validation.
        if (errors.length > 0) {
            const detail = errors
                .slice(0, 10)
                .map((e) => `row ${e.row}: ${e.error}`)
                .join('; ');
            sendError(res, `Import rejected: ${errors.length} invalid row(s)`, 400, detail);
            return;
        }

        const batch = db.batch();
        products.forEach((product) => {
            batch.set(db.collection(COLLECTIONS.PRODUCTS).doc(product.id), product);
        });
        await batch.commit();

        sendSuccess(res, {
            imported: products.length,
            productIds: products.map((p) => p.id),
        }, `${products.length} products imported`, 201);
    } catch (error: unknown) {
        sendError(res, 'Failed to import products', 500);
    }
};
