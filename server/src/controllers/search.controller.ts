import { Request, Response } from 'express';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { getFromCache, setInCache } from '../config/redis';
import logger from '../config/logger';

/**
 * @description Search products by name, description, or keyword.
 * Supports filtering by category, price range, and sorting.
 * Results are cached for 60 seconds.
 */
export const searchProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        const {
            q,
            category,
            minPrice,
            maxPrice,
            sort = 'name_asc',
            page = '1',
            limit = '20',
        } = req.query;

        const query = (q as string || '').trim().toLowerCase();
        if (!query || query.length < 2) {
            sendError(res, 'Search query must be at least 2 characters', 400);
            return;
        }

        const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
        const limitNum = Math.min(Math.max(1, parseInt(limit as string, 10) || 20), 50);

        // Check cache first
        const cacheKey = `search:${query}:${category || ''}:${minPrice || ''}:${maxPrice || ''}:${sort}:${pageNum}:${limitNum}`;
        const cached = await getFromCache(cacheKey);
        if (cached) {
            try {
                const parsed = JSON.parse(cached);
                sendSuccess(res, parsed.data, 'Search results (cached)', 200, parsed.pagination);
                return;
            } catch {
                // cache miss — continue to query
            }
        }

        // Fetch all active products (Firestore doesn't support full-text search natively)
        let firestoreQuery: FirebaseFirestore.Query = db.collection(COLLECTIONS.PRODUCTS)
            .where('isActive', '==', true);

        if (category) {
            firestoreQuery = firestoreQuery.where('categoryId', '==', category);
        }

        const snapshot = await firestoreQuery.get();

        // Client-side filtering (Firestore limitation for text search)
        let results = snapshot.docs
            .map(doc => doc.data())
            .filter(product => {
                const nameEn = (product.name_en || '').toLowerCase();
                const nameSi = (product.name_si || '').toLowerCase();
                const descEn = (product.description_en || '').toLowerCase();
                const descSi = (product.description_si || '').toLowerCase();
                const tags = (product.tags || []).map((t: string) => t.toLowerCase());

                return nameEn.includes(query) ||
                       nameSi.includes(query) ||
                       descEn.includes(query) ||
                       descSi.includes(query) ||
                       tags.some((t: string) => t.includes(query));
            });

        // Price filtering
        if (minPrice) {
            const min = parseFloat(minPrice as string);
            if (!isNaN(min)) {
                results = results.filter(p => (p.basePrice || 0) >= min);
            }
        }
        if (maxPrice) {
            const max = parseFloat(maxPrice as string);
            if (!isNaN(max)) {
                results = results.filter(p => (p.basePrice || 0) <= max);
            }
        }

        // Sorting
        switch (sort) {
            case 'price_asc':
                results.sort((a, b) => (a.basePrice || 0) - (b.basePrice || 0));
                break;
            case 'price_desc':
                results.sort((a, b) => (b.basePrice || 0) - (a.basePrice || 0));
                break;
            case 'newest':
                results.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
                break;
            case 'name_asc':
            default:
                results.sort((a, b) => (a.name_en || '').localeCompare(b.name_en || ''));
                break;
        }

        // Pagination
        const total = results.length;
        const totalPages = Math.ceil(total / limitNum);
        const startIndex = (pageNum - 1) * limitNum;
        const paginatedResults = results.slice(startIndex, startIndex + limitNum);

        const pagination = {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages,
        };

        // Cache for 60 seconds
        try {
            await setInCache(cacheKey, JSON.stringify({ data: paginatedResults, pagination }), 60);
        } catch {
            // cache write failure is non-fatal
        }

        logger.info('Product search executed', {
            query,
            resultCount: total,
            page: pageNum,
        });

        sendSuccess(res, paginatedResults, `Found ${total} products`, 200, pagination);
    } catch (error: unknown) {
        logger.error('Search failed', { error: error instanceof Error ? error.message : 'Unknown' });
        sendError(res, 'Failed to search products', 500);
    }
};
