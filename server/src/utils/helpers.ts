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
 * Build search terms array from bilingual text
 * Used for enabling bilingual search on products
 */
export const buildSearchTerms = (name_en: string, name_si: string, description_en?: string): string[] => {
    const terms: string[] = [];

    // Add English terms
    name_en.toLowerCase().split(/\s+/).forEach(t => terms.push(t));
    if (description_en) {
        description_en.toLowerCase().split(/\s+/).forEach(t => terms.push(t));
    }

    // Add Sinhala terms
    name_si.split(/\s+/).forEach(t => terms.push(t));

    // Add full names
    terms.push(name_en.toLowerCase());
    terms.push(name_si);

    return [...new Set(terms)]; // Remove duplicates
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
