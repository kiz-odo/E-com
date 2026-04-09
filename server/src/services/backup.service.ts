import * as admin from 'firebase-admin';
import logger from '../config/logger';

/**
 * Database Backup Service.
 * Exports Firestore collections to JSON for backup purposes.
 * For production: Use Firestore scheduled exports to Cloud Storage.
 *
 * Environment variables:
 * - BACKUP_BUCKET: Cloud Storage bucket for backups
 * - BACKUP_COLLECTIONS: Comma-separated list of collections to back up (default: all)
 */

const ALL_COLLECTIONS = [
    'users', 'products', 'categories', 'carts', 'orders', 'payments',
    'subscriptions', 'combos', 'recipes', 'reviews', 'wishlists',
    'notifications', 'deliveryAreas', 'loyaltyTransactions', 'referrals', 'coupons',
];

interface BackupResult {
    success: boolean;
    collections: { name: string; documentCount: number }[];
    totalDocuments: number;
    durationMs: number;
    error?: string;
}

/**
 * Export collections to Cloud Storage using Firestore's built-in export.
 * This is the recommended approach for production backups.
 */
export async function exportToCloudStorage(bucketName?: string): Promise<BackupResult> {
    const start = Date.now();
    const bucket = bucketName || process.env.BACKUP_BUCKET;

    if (!bucket) {
        logger.warn('Backup: No BACKUP_BUCKET configured');
        return {
            success: false,
            collections: [],
            totalDocuments: 0,
            durationMs: Date.now() - start,
            error: 'BACKUP_BUCKET not configured',
        };
    }

    try {
        const projectId = process.env.FIREBASE_PROJECT_ID;
        const outputUri = `gs://${bucket}/backups/${new Date().toISOString().split('T')[0]}`;

        // Use Firestore Admin API for managed export
        // Note: Requires 'datastore.databases.export' permission
        const client = new admin.firestore.v1.FirestoreAdminClient();
        const [operation] = await client.exportDocuments({
            name: `projects/${projectId}/databases/(default)`,
            outputUriPrefix: outputUri,
            collectionIds: ALL_COLLECTIONS,
        });

        logger.info('Backup: Export initiated', { outputUri, operationName: operation.name });

        return {
            success: true,
            collections: ALL_COLLECTIONS.map(name => ({ name, documentCount: -1 })),
            totalDocuments: -1,
            durationMs: Date.now() - start,
        };
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('Backup: Export failed', { error: message });
        return {
            success: false,
            collections: [],
            totalDocuments: 0,
            durationMs: Date.now() - start,
            error: message,
        };
    }
}

/**
 * Export collections to JSON (for development/small datasets).
 * Returns JSON data that can be saved to a file.
 */
export async function exportToJSON(collections?: string[]): Promise<{
    success: boolean;
    data: Record<string, Array<Record<string, unknown>>>;
    stats: BackupResult;
}> {
    const start = Date.now();
    const collectionsToExport = collections || ALL_COLLECTIONS;
    const data: Record<string, Array<Record<string, unknown>>> = {};
    const stats: { name: string; documentCount: number }[] = [];
    let totalDocs = 0;

    const db = admin.firestore();

    for (const collectionName of collectionsToExport) {
        try {
            const snapshot = await db.collection(collectionName).get();
            data[collectionName] = snapshot.docs.map(doc => ({
                _id: doc.id,
                ...doc.data(),
            }));
            stats.push({ name: collectionName, documentCount: snapshot.size });
            totalDocs += snapshot.size;
        } catch (error: unknown) {
            logger.error(`Backup: Failed to export ${collectionName}`, {
                error: error instanceof Error ? error.message : String(error),
            });
            stats.push({ name: collectionName, documentCount: 0 });
        }
    }

    const durationMs = Date.now() - start;
    logger.info('Backup: JSON export completed', { totalDocs, durationMs, collections: collectionsToExport.length });

    return {
        success: true,
        data,
        stats: {
            success: true,
            collections: stats,
            totalDocuments: totalDocs,
            durationMs,
        },
    };
}

/**
 * Import JSON data back into Firestore (restore).
 * Use with caution - this overwrites existing documents.
 */
export async function importFromJSON(data: Record<string, Array<Record<string, unknown>>>): Promise<{
    success: boolean;
    imported: number;
    errors: number;
}> {
    const db = admin.firestore();
    let imported = 0;
    let errors = 0;

    for (const [collectionName, documents] of Object.entries(data)) {
        for (const doc of documents) {
            try {
                const { _id, ...docData } = doc;
                const candidateId = _id ?? docData.id;
                const docId = typeof candidateId === 'string' ? candidateId : null;
                if (docId) {
                    await db.collection(collectionName).doc(docId).set(docData);
                } else {
                    await db.collection(collectionName).add(docData);
                }
                imported++;
            } catch (error: unknown) {
                errors++;
                logger.error(`Backup: Failed to import doc to ${collectionName}`, {
                    error: error instanceof Error ? error.message : String(error),
                });
            }
        }
    }

    logger.info('Backup: Import completed', { imported, errors });
    return { success: errors === 0, imported, errors };
}

/**
 * Get backup status and last backup info.
 */
export function getBackupConfig(): {
    configured: boolean;
    bucket: string | null;
    collections: string[];
    recommendation: string;
} {
    const bucket = process.env.BACKUP_BUCKET || null;
    return {
        configured: !!bucket,
        bucket,
        collections: ALL_COLLECTIONS,
        recommendation: bucket
            ? 'Use exportToCloudStorage() with a Cloud Scheduler for automated daily backups'
            : 'Set BACKUP_BUCKET env var and enable Firestore scheduled exports',
    };
}
