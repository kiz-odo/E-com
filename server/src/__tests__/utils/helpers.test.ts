import { generateId, now, buildSearchTerms, calculateLoyaltyPoints, paginate } from '../../utils/helpers';

describe('helpers', () => {
    describe('generateId', () => {
        it('should return a valid UUID string', () => {
            const id = generateId();
            expect(id).toBeDefined();
            expect(typeof id).toBe('string');
            expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
        });

        it('should generate unique IDs', () => {
            const ids = new Set(Array.from({ length: 100 }, () => generateId()));
            expect(ids.size).toBe(100);
        });
    });

    describe('now', () => {
        it('should return a valid ISO timestamp', () => {
            const timestamp = now();
            expect(timestamp).toBeDefined();
            expect(new Date(timestamp).toISOString()).toBe(timestamp);
        });
    });

    describe('buildSearchTerms', () => {
        it('should build search terms from English and Sinhala names', () => {
            const terms = buildSearchTerms('Fresh Carrot', 'කැරට්');
            expect(terms).toContain('fresh');
            expect(terms).toContain('carrot');
            expect(terms).toContain('කැරට්');
            expect(terms).toContain('fresh carrot');
        });

        it('should include description terms when provided', () => {
            const terms = buildSearchTerms('Carrot', 'කැරට්', 'Organic fresh vegetable');
            expect(terms).toContain('organic');
            expect(terms).toContain('vegetable');
        });

        it('should deduplicate terms', () => {
            const terms = buildSearchTerms('Carrot Carrot', 'කැරට්');
            const duplicates = terms.filter((t, i) => terms.indexOf(t) !== i);
            expect(duplicates).toHaveLength(0);
        });

        it('should handle empty description', () => {
            const terms = buildSearchTerms('Tomato', 'තක්කාලි');
            expect(terms.length).toBeGreaterThan(0);
        });
    });

    describe('calculateLoyaltyPoints', () => {
        it('should calculate correct points for standard rate', () => {
            expect(calculateLoyaltyPoints(1000, 5)).toBe(50);
        });

        it('should calculate correct points for custom rate', () => {
            expect(calculateLoyaltyPoints(1000, 10)).toBe(100);
        });

        it('should return 0 for 0 amount', () => {
            expect(calculateLoyaltyPoints(0)).toBe(0);
        });

        it('should floor fractional points', () => {
            expect(calculateLoyaltyPoints(150, 5)).toBe(7);
        });

        it('should use default rate of 5 when not specified', () => {
            expect(calculateLoyaltyPoints(200)).toBe(10);
        });
    });

    describe('paginate', () => {
        const items = Array.from({ length: 25 }, (_, i) => i + 1);

        it('should return first page correctly', () => {
            const result = paginate(items, 1, 10);
            expect(result.data).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
            expect(result.total).toBe(25);
            expect(result.totalPages).toBe(3);
        });

        it('should return second page correctly', () => {
            const result = paginate(items, 2, 10);
            expect(result.data).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
        });

        it('should return last partial page', () => {
            const result = paginate(items, 3, 10);
            expect(result.data).toEqual([21, 22, 23, 24, 25]);
        });

        it('should return empty for out-of-range page', () => {
            const result = paginate(items, 10, 10);
            expect(result.data).toEqual([]);
        });

        it('should use default page 1 and limit 10', () => {
            const result = paginate(items);
            expect(result.data).toHaveLength(10);
        });

        it('should handle empty array', () => {
            const result = paginate([], 1, 10);
            expect(result.data).toEqual([]);
            expect(result.total).toBe(0);
            expect(result.totalPages).toBe(0);
        });
    });
});
