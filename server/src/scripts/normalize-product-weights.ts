import dotenv from 'dotenv';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { now } from '../utils/helpers';
import { isLeafyGreensCategory, normalizeProductWeightOptions } from '../utils/productWeights';
import { Product } from '../types/product.types';

dotenv.config();

const chunk = <T>(items: T[], size: number): T[][] => {
    const result: T[][] = [];
    for (let i = 0; i < items.length; i += size) {
        result.push(items.slice(i, i + size));
    }
    return result;
};

const sameWeightOptions = (a: unknown, b: unknown): boolean => {
    return JSON.stringify(a) === JSON.stringify(b);
};

async function normalizeProductWeights(): Promise<void> {
    console.log('Starting weight option normalization for products...');

    const snapshot = await db.collection(COLLECTIONS.PRODUCTS).get();
    const docs = snapshot.docs;

    let updated = 0;
    let skippedLeafy = 0;
    let unchanged = 0;

    const updates: Array<{ id: string; payload: { weightOptions: unknown; updatedAt: string } }> = [];

    for (const doc of docs) {
        const data = doc.data() as Partial<Product>;
        const categoryId = typeof data.categoryId === 'string' ? data.categoryId : '';

        if (isLeafyGreensCategory(categoryId)) {
            skippedLeafy += 1;
            continue;
        }

        const basePrice = typeof data.basePrice === 'number' ? data.basePrice : 0;
        const normalizedWeightOptions = normalizeProductWeightOptions({
            categoryId,
            basePrice,
            weightOptions: data.weightOptions,
        });

        if (sameWeightOptions(data.weightOptions, normalizedWeightOptions)) {
            unchanged += 1;
            continue;
        }

        updates.push({
            id: doc.id,
            payload: {
                weightOptions: normalizedWeightOptions,
                updatedAt: now(),
            },
        });
    }

    const batches = chunk(updates, 400);
    for (const group of batches) {
        const batch = db.batch();
        for (const entry of group) {
            const ref = db.collection(COLLECTIONS.PRODUCTS).doc(entry.id);
            batch.update(ref, entry.payload);
        }
        await batch.commit();
        updated += group.length;
    }

    console.log('Weight normalization completed.');
    console.log(`Total products scanned: ${docs.length}`);
    console.log(`Updated products: ${updated}`);
    console.log(`Unchanged products: ${unchanged}`);
    console.log(`Leafy-greens products skipped: ${skippedLeafy}`);
}

normalizeProductWeights()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('Weight normalization failed:', error);
        process.exit(1);
    });
