import * as admin from 'firebase-admin';
import logger from '../config/logger';

/**
 * Firebase Storage Service for file uploads.
 * Handles product images, bank transfer receipts, and other file uploads.
 *
 * Environment variables:
 * - FIREBASE_STORAGE_BUCKET (default: {projectId}.appspot.com)
 */

const BUCKET_NAME = process.env.FIREBASE_STORAGE_BUCKET
    || `${process.env.FIREBASE_PROJECT_ID || 'veggie-ecom-dev'}.appspot.com`;

function getBucket(): admin.storage.Storage {
    return admin.storage();
}

interface UploadResult {
    success: boolean;
    url?: string;
    path?: string;
    error?: string;
}

interface UploadOptions {
    folder: string;         // e.g. 'products', 'receipts', 'avatars'
    filename?: string;      // Custom filename (auto-generated if not provided)
    contentType?: string;
    metadata?: Record<string, string>;
    public?: boolean;
}

/**
 * Upload a file buffer to Firebase Storage.
 */
export async function uploadFile(
    buffer: Buffer,
    options: UploadOptions,
): Promise<UploadResult> {
    try {
        const ext = getExtensionFromContentType(options.contentType || 'application/octet-stream');
        const filename = options.filename || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
        const filePath = `${options.folder}/${filename}`;

        const bucket = getBucket().bucket(BUCKET_NAME);
        const file = bucket.file(filePath);

        await file.save(buffer, {
            metadata: {
                contentType: options.contentType || 'application/octet-stream',
                metadata: options.metadata || {},
            },
        });

        let fileUrl: string;
        if (options.public) {
            await file.makePublic();
            fileUrl = `https://storage.googleapis.com/${BUCKET_NAME}/${filePath}`;
        } else {
            const [signedUrl] = await file.getSignedUrl({
                action: 'read',
                expires: Date.now() + 24 * 60 * 60 * 1000,
            });
            fileUrl = signedUrl;
        }

        logger.info('Storage: File uploaded', { path: filePath, size: buffer.length });
        return { success: true, url: fileUrl, path: filePath };
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('Storage: Upload failed', { error: message, folder: options.folder });
        return { success: false, error: message };
    }
}

/**
 * Upload a product image.
 */
export async function uploadProductImage(buffer: Buffer, productId: string, contentType: string): Promise<UploadResult> {
    return uploadFile(buffer, {
        folder: `products/${productId}`,
        contentType,
        metadata: { productId },
        public: true,
    });
}

/**
 * Upload a bank transfer receipt.
 */
export async function uploadReceipt(buffer: Buffer, orderId: string, contentType: string): Promise<UploadResult> {
    return uploadFile(buffer, {
        folder: `receipts/${orderId}`,
        contentType,
        metadata: { orderId },
        public: false,
    });
}

/**
 * Upload a user avatar.
 */
export async function uploadAvatar(buffer: Buffer, userId: string, contentType: string): Promise<UploadResult> {
    return uploadFile(buffer, {
        folder: 'avatars',
        filename: `${userId}${getExtensionFromContentType(contentType)}`,
        contentType,
        metadata: { userId },
        public: true,
    });
}

/**
 * Delete a file from Firebase Storage.
 */
export async function deleteFile(filePath: string): Promise<boolean> {
    try {
        const bucket = getBucket().bucket(BUCKET_NAME);
        await bucket.file(filePath).delete();
        logger.info('Storage: File deleted', { path: filePath });
        return true;
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('Storage: Delete failed', { path: filePath, error: message });
        return false;
    }
}

/**
 * Delete all files in a folder (e.g., all product images).
 */
export async function deleteFolder(folderPath: string): Promise<number> {
    try {
        const bucket = getBucket().bucket(BUCKET_NAME);
        const [files] = await bucket.getFiles({ prefix: folderPath });
        let count = 0;
        for (const file of files) {
            await file.delete();
            count++;
        }
        logger.info('Storage: Folder deleted', { path: folderPath, count });
        return count;
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('Storage: Folder delete failed', { path: folderPath, error: message });
        return 0;
    }
}

/**
 * Generate a signed URL for temporary file access.
 */
export async function getSignedUrl(filePath: string, expiresInMinutes: number = 60): Promise<string | null> {
    try {
        const bucket = getBucket().bucket(BUCKET_NAME);
        const [url] = await bucket.file(filePath).getSignedUrl({
            action: 'read',
            expires: Date.now() + expiresInMinutes * 60 * 1000,
        });
        return url;
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('Storage: Failed to generate signed URL', { path: filePath, error: message });
        return null;
    }
}

function getExtensionFromContentType(contentType: string): string {
    const map: Record<string, string> = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
        'image/gif': '.gif',
        'application/pdf': '.pdf',
    };
    return map[contentType] || '';
}
