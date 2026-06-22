import { isLeafyGreensCategory, normalizeProductWeightOptions } from '../../utils/productWeights';

describe('productWeights utils', () => {
    describe('isLeafyGreensCategory', () => {
        it('returns true for leafy category ids', () => {
            expect(isLeafyGreensCategory('cat-leafy-greens')).toBe(true);
            expect(isLeafyGreensCategory('LEAFY')).toBe(true);
        });

        it('returns false for non-leafy categories', () => {
            expect(isLeafyGreensCategory('cat-vegetables')).toBe(false);
            expect(isLeafyGreensCategory('')).toBe(false);
            expect(isLeafyGreensCategory(undefined)).toBe(false);
        });
    });

    describe('normalizeProductWeightOptions', () => {
        it('adds default 50g/100g/250g/500g/1kg weights for non-leafy products', () => {
            const result = normalizeProductWeightOptions({
                categoryId: 'cat-vegetables',
                basePrice: 400,
                weightOptions: [{ weight: '250g', price: 100, unit: 'g' }],
            });

            expect(result).toEqual(
                expect.arrayContaining([
                    { weight: '250g', price: 100, unit: 'g' },
                    { weight: '50g', price: 20, unit: 'g' },
                    { weight: '100g', price: 40, unit: 'g' },
                    { weight: '500g', price: 200, unit: 'g' },
                    { weight: '1kg', price: 400, unit: 'kg' },
                ]),
            );
        });

        it('does not override existing default weight prices if already present', () => {
            const result = normalizeProductWeightOptions({
                categoryId: 'cat-fruits',
                basePrice: 400,
                weightOptions: [
                    { weight: '50g', price: 25, unit: 'g' },
                    { weight: '1kg', price: 380, unit: 'kg' },
                ],
            });

            expect(result).toEqual(
                expect.arrayContaining([
                    { weight: '50g', price: 25, unit: 'g' },
                    { weight: '1kg', price: 380, unit: 'kg' },
                    { weight: '100g', price: 40, unit: 'g' },
                    { weight: '250g', price: 100, unit: 'g' },
                    { weight: '500g', price: 200, unit: 'g' },
                ]),
            );
        });

        it('leaves leafy-green weights unchanged', () => {
            const leafyWeights = [
                { weight: '250g', price: 30, unit: 'g' as const },
                { weight: '500g', price: 60, unit: 'g' as const },
            ];

            const result = normalizeProductWeightOptions({
                categoryId: 'cat-leafy-greens',
                basePrice: 120,
                weightOptions: leafyWeights,
            });

            expect(result).toEqual(leafyWeights);
        });

        it('regression(#1 overcharge): synthesizes fractional sub-kg prices for products with no stored options', () => {
            // A legacy product with empty weightOptions must NOT fall back to base price for
            // sub-kg sizes — that was the overcharge bug (e.g. 250g charged at full 4000).
            const result = normalizeProductWeightOptions({
                categoryId: 'cat-vegetables',
                basePrice: 4000,
                weightOptions: [],
            });

            const priceByWeight = Object.fromEntries(result.map((o) => [o.weight, o.price]));
            expect(priceByWeight['1kg']).toBe(4000);
            expect(priceByWeight['500g']).toBe(2000); // half — NOT 4000
            expect(priceByWeight['250g']).toBe(1000); // quarter — NOT 4000
            expect(priceByWeight['100g']).toBe(400);
            expect(priceByWeight['50g']).toBe(200);
        });

        it('deduplicates repeated weights', () => {
            const result = normalizeProductWeightOptions({
                categoryId: 'cat-spices',
                basePrice: 500,
                weightOptions: [
                    { weight: '500g', price: 250, unit: 'g' },
                    { weight: '500g', price: 260, unit: 'g' },
                ],
            });

            expect(result.filter((option) => option.weight === '500g')).toHaveLength(1);
        });
    });
});
