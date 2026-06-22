import { WeightOption } from '../types/product.types';

const STANDARD_NON_LEAFY_WEIGHTS = ['50g', '100g', '250g', '500g', '1kg'] as const;
const STANDARD_WEIGHT_SET = new Set(STANDARD_NON_LEAFY_WEIGHTS.map((weight) => weight.toLowerCase()));

const WEIGHT_PRICE_MULTIPLIER: Record<(typeof STANDARD_NON_LEAFY_WEIGHTS)[number], number> = {
    '50g': 0.05,
    '100g': 0.1,
    '250g': 0.25,
    '500g': 0.5,
    '1kg': 1,
};

const normalizeWeight = (weight: string): string => weight.replace(/\s+/g, '').toLowerCase();

const inferUnit = (weight: string): 'g' | 'kg' => normalizeWeight(weight).endsWith('kg') ? 'kg' : 'g';

const toSafePrice = (value: unknown): number => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
    return value;
};

const computePrice = (basePrice: number, weight: (typeof STANDARD_NON_LEAFY_WEIGHTS)[number]): number => {
    if (!Number.isFinite(basePrice) || basePrice <= 0) return 0;
    const computed = Math.round(basePrice * WEIGHT_PRICE_MULTIPLIER[weight]);
    return Math.max(1, computed);
};

const sanitizeWeightOptions = (weightOptions: unknown): WeightOption[] => {
    if (!Array.isArray(weightOptions)) return [];

    const deduped: WeightOption[] = [];
    const seen = new Set<string>();

    for (const option of weightOptions) {
        if (!option || typeof option !== 'object') continue;

        const record = option as Record<string, unknown>;
        const rawWeight = typeof record.weight === 'string' ? record.weight.trim() : '';
        if (!rawWeight) continue;

        const normalized = normalizeWeight(rawWeight);
        if (seen.has(normalized)) continue;
        seen.add(normalized);

        const rawUnit = record.unit;
        const unit: 'g' | 'kg' = rawUnit === 'g' || rawUnit === 'kg'
            ? rawUnit
            : inferUnit(rawWeight);

        deduped.push({
            weight: rawWeight,
            unit,
            price: toSafePrice(record.price),
        });
    }

    return deduped;
};

export const isLeafyGreensCategory = (categoryId: string | undefined | null): boolean => {
    if (!categoryId) return false;
    const normalized = categoryId.trim().toLowerCase();
    return normalized.includes('leafy');
};

interface NormalizeWeightOptionsArgs {
    categoryId: string | undefined | null;
    basePrice: number;
    weightOptions: unknown;
}

export const normalizeProductWeightOptions = ({
    categoryId,
    basePrice,
    weightOptions,
}: NormalizeWeightOptionsArgs): WeightOption[] => {
    const existing = sanitizeWeightOptions(weightOptions);

    if (isLeafyGreensCategory(categoryId)) {
        return existing;
    }

    const existingByWeight = new Map(existing.map((option) => [
        normalizeWeight(option.weight),
        option,
    ]));

    const standardOptions: WeightOption[] = STANDARD_NON_LEAFY_WEIGHTS.map((weight) => {
        const existingOption = existingByWeight.get(normalizeWeight(weight));
        if (existingOption) {
            return {
                weight,
                unit: inferUnit(weight),
                price: toSafePrice(existingOption.price),
            };
        }

        return {
            weight,
            unit: inferUnit(weight),
            price: computePrice(basePrice, weight),
        };
    });

    const extraOptions = existing.filter((option) => {
        return !STANDARD_WEIGHT_SET.has(normalizeWeight(option.weight));
    });

    return [...standardOptions, ...extraOptions];
};
