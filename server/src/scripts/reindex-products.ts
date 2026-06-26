/**
 * Backfill / rebuild the product search index.
 *
 * Recomputes every product's `searchTerms` array using the current
 * buildSearchTerms implementation (prefix index). Run this once after deploying
 * the prefix-search change so existing products become searchable by prefix,
 * and any time the indexing logic changes.
 *
 * Usage:  npm run reindex   (from the server/ directory)
 */
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { buildSearchTerms, now } from '../utils/helpers';
import dotenv from 'dotenv';

dotenv.config();

const BATCH_SIZE = 400; // Firestore allows up to 500 writes per batch.

async function reindexProducts(): Promise<void> {
    console.log('🔄 Rebuilding product search index...');

    const snapshot = await db.collection(COLLECTIONS.PRODUCTS).get();
    if (snapshot.empty) {
        console.log('ℹ️  No products found. Nothing to reindex.');
        return;
    }

    const docs = snapshot.docs;
    let updated = 0;

    for (let i = 0; i < docs.length; i += BATCH_SIZE) {
        const batch = db.batch();
        const slice = docs.slice(i, i + BATCH_SIZE);

        for (const doc of slice) {
            const data = doc.data();
            const searchTerms = buildSearchTerms(
                data.name_en || '',
                data.name_si || '',
                data.description_en,
            );
            batch.update(doc.ref, { searchTerms, updatedAt: now() });
        }

        await batch.commit();
        updated += slice.length;
        console.log(`   ...reindexed ${updated}/${docs.length}`);
    }

    console.log(`✅ Reindexed ${updated} product(s).`);
}

reindexProducts()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('❌ Reindex failed:', error);
        process.exit(1);
    });
