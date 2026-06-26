import { Request, Response } from 'express';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { getFromCache, setInCache } from '../config/redis';
import { tokenizeSearchQuery } from '../utils/helpers';
import logger from '../config/logger';

/**
 * @description Search products by name (prefix / search-as-you-type) and keyword.
 * Text matching is served by the `searchTerms` prefix index via Firestore
 * `array-contains-any`, so we no longer scan the whole catalogue per query.
 * Supports filtering by category, price range, and sorting. Cached for 60s.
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

        // Tokenise the query and match against the product search index.
        // `searchTerms` stores word prefixes (built by buildSearchTerms), so the
        // database does the text filtering via array-contains-any instead of us
        // reading the entire catalogue into memory on every search.
        const tokens = tokenizeSearchQuery(query);
        if (tokens.length === 0) {
            sendError(res, 'Search query must be at least 2 characters', 400);
            return;
        }

        let firestoreQuery: FirebaseFirestore.Query = db.collection(COLLECTIONS.PRODUCTS)
            .where('isActive', '==', true);

        if (category) {
            firestoreQuery = firestoreQuery.where('categoryId', '==', category);
        }

        // Indexed text match (requires composite index — see firestore.indexes.json).
        firestoreQuery = firestoreQuery.where('searchTerms', 'array-contains-any', tokens);

        const snapshot = await firestoreQuery.get();
        let results = snapshot.docs.map(doc => doc.data());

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
            case 'name_desc':
                results.sort((a, b) => (b.name_en || '').localeCompare(a.name_en || ''));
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
