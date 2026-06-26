import { v4 as uuidv4 } from 'uuid';

/**
 * Generate a unique ID
 */
export const generateId = (): string => uuidv4();

/**
 * Get current ISO timestamp
 */
export const now = (): string => new Date().toISOString();

/**
 * Longest prefix stored/queried in the search index. Caps the size of the
 * `searchTerms` array per product and bounds query tokens so they always line
 * up with a stored prefix.
 */
export const MAX_PREFIX_LENGTH = 15;

/**
 * Add a word and all of its prefixes (length 2..MAX_PREFIX_LENGTH) to a set.
 * Storing prefixes is what turns `searchTerms` into a real prefix index:
 * a query like "carr" can be matched against the catalogue with a single
 * Firestore `array-contains-any` instead of scanning every product in memory.
 */
const addWordWithPrefixes = (word: string, set: Set<string>): void => {
    const w = word.trim();
    if (!w) return;
    set.add(w); // always keep the full word (covers words longer than the cap)
    const upper = Math.min(w.length, MAX_PREFIX_LENGTH);
    for (let i = 2; i <= upper; i++) {
        set.add(w.slice(0, i));
    }
};

/**
 * Build the search-index terms for a product from its bilingual text.
 *
 * Names (English + Sinhala) are expanded into prefixes so search-as-you-type
 * works; description words are indexed as whole words only to keep the array
 * bounded. The result is stored on the product's `searchTerms` field and queried
 * with Firestore `array-contains-any` (see search.controller).
 */
export const buildSearchTerms = (name_en: string, name_si: string, description_en?: string): string[] => {
    const terms = new Set<string>();

    // Name words → full word + prefixes (the main search surface)
    name_en.toLowerCase().split(/\s+/).forEach(w => addWordWithPrefixes(w, terms));
    name_si.split(/\s+/).forEach(w => addWordWithPrefixes(w, terms));

    // Description words → whole words only (bounds index size)
    if (description_en) {
        description_en.toLowerCase().split(/\s+/).forEach(w => {
            const t = w.trim();
            if (t.length >= 2) terms.add(t);
        });
    }

    // Full names as single tokens (exact-phrase lookups)
    terms.add(name_en.toLowerCase().trim());
    terms.add(name_si.trim());

    terms.delete('');
    return [...terms];
};

/**
 * Tokenise a raw search query into the terms used for an `array-contains-any`
 * lookup against `searchTerms`. Each token is lower-cased and capped at
 * MAX_PREFIX_LENGTH so it always aligns with a stored prefix, and the list is
 * de-duplicated and capped (Firestore allows at most 30 disjunction values).
 */
export const tokenizeSearchQuery = (query: string, maxTokens: number = 30): string[] => {
    const normalized = query.toLowerCase().trim();
    if (!normalized) return [];

    const tokens = normalized
        .split(/\s+/)
        .map(t => t.trim())
        .filter(t => t.length >= 2)
        .map(t => t.slice(0, MAX_PREFIX_LENGTH));

    // Fall back to the whole query (e.g. a single short word) when nothing qualifies.
    const unique = [...new Set(tokens.length > 0 ? tokens : [normalized.slice(0, MAX_PREFIX_LENGTH)])];
    return unique.slice(0, maxTokens);
};

/**
 * Calculate loyalty points earned from an order amount
 */
export const calculateLoyaltyPoints = (amount: number, pointsPer100: number = 5): number => {
    return Math.floor((amount / 100) * pointsPer100);
};

/**
 * Paginate an array
 */
export const paginate = <T>(items: T[], page: number = 1, limit: number = 10): { data: T[]; total: number; totalPages: number } => {
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const data = items.slice(startIndex, endIndex);

    return {
        data,
        total: items.length,
        totalPages: Math.ceil(items.length / limit),
    };
};
