import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';

// Multer file type declaration
interface MulterFile {
    fieldname: string;
    originalname: string;
    encoding: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
}

/**
 * File upload validation middleware.
 * Validates file type, size, and content for bank transfer receipt uploads
 * and other file upload endpoints.
 */

// Allowed MIME types for receipt uploads
const ALLOWED_IMAGE_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
];

// Maximum file sizes
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_RECEIPT_SIZE = 10 * 1024 * 1024; // 10MB for bank receipts (PDFs can be larger)

// Magic bytes for file type verification (doesn't trust Content-Type alone)
const FILE_SIGNATURES: Record<string, number[][]> = {
    'image/jpeg': [[0xFF, 0xD8, 0xFF]],
    'image/png': [[0x89, 0x50, 0x4E, 0x47]],
    'image/gif': [[0x47, 0x49, 0x46, 0x38]],
    'image/webp': [[0x52, 0x49, 0x46, 0x46]], // RIFF header
    'application/pdf': [[0x25, 0x50, 0x44, 0x46]], // %PDF
};

/**
 * Validate file upload for general images.
 */
export const validateImageUpload = (req: Request, res: Response, next: NextFunction): void => {
    validateUpload(req, res, next, {
        allowedTypes: ALLOWED_IMAGE_TYPES.filter(t => t.startsWith('image/')),
        maxSize: MAX_FILE_SIZE,
        fieldName: 'file',
    });
};

/**
 * Validate file upload for bank transfer receipts.
 * Allows images and PDFs.
 */
export const validateReceiptUpload = (req: Request, res: Response, next: NextFunction): void => {
    validateUpload(req, res, next, {
        allowedTypes: ALLOWED_IMAGE_TYPES,
        maxSize: MAX_RECEIPT_SIZE,
        fieldName: 'receipt',
    });
};

interface UploadOptions {
    allowedTypes: string[];
    maxSize: number;
    fieldName: string;
}

type UploadRequest = Request & {
    file?: MulterFile;
    files?: Record<string, MulterFile[]>;
    body: Request['body'] & { receiptUrl?: string };
};

function validateUpload(req: Request, res: Response, next: NextFunction, options: UploadOptions): void {
    const uploadReq = req as UploadRequest;
    // If no file uploaded (e.g., URL-based receipt), skip validation
    if (!uploadReq.file && !uploadReq.files) {
        // Check if receiptUrl is provided instead of direct upload
        if (uploadReq.body.receiptUrl) {
            // Validate URL format
            try {
                const url = new URL(uploadReq.body.receiptUrl);
                if (!['http:', 'https:'].includes(url.protocol)) {
                    res.status(400).json({
                        success: false,
                        message: 'Invalid receipt URL. Only HTTP/HTTPS URLs are allowed.',
                    });
                    return;
                }
            } catch {
                res.status(400).json({
                    success: false,
                    message: 'Invalid receipt URL format.',
                });
                return;
            }
        }
        return next();
    }

    const file: MulterFile | undefined = uploadReq.file || uploadReq.files?.[options.fieldName]?.[0];
    if (!file) return next();

    // Validate MIME type
    if (!options.allowedTypes.includes(file.mimetype)) {
        logger.warn('File upload: Invalid file type', {
            mimetype: file.mimetype,
            filename: file.originalname,
            userId: req.user?.uid,
        });
        res.status(400).json({
            success: false,
            message: `Invalid file type: ${file.mimetype}. Allowed types: ${options.allowedTypes.join(', ')}`,
        });
        return;
    }

    // Validate file size
    if (file.size > options.maxSize) {
        res.status(400).json({
            success: false,
            message: `File too large. Maximum size: ${(options.maxSize / 1024 / 1024).toFixed(0)}MB`,
        });
        return;
    }

    // Validate file extension matches MIME type
    const ext = file.originalname.split('.').pop()?.toLowerCase();
    const validExtensions: Record<string, string[]> = {
        'image/jpeg': ['jpg', 'jpeg'],
        'image/png': ['png'],
        'image/gif': ['gif'],
        'image/webp': ['webp'],
        'application/pdf': ['pdf'],
    };

    const allowedExts = validExtensions[file.mimetype];
    if (allowedExts && ext && !allowedExts.includes(ext)) {
        logger.warn('File upload: Extension mismatch', {
            mimetype: file.mimetype,
            extension: ext,
            userId: req.user?.uid,
        });
        res.status(400).json({
            success: false,
            message: 'File extension does not match its content type.',
        });
        return;
    }

    // Validate magic bytes (if buffer is available)
    if (file.buffer) {
        const signatures = FILE_SIGNATURES[file.mimetype];
        if (signatures) {
            const isValid = signatures.some(sig =>
                sig.every((byte, i) => file.buffer[i] === byte)
            );
            if (!isValid) {
                logger.warn('File upload: Magic bytes mismatch', {
                    mimetype: file.mimetype,
                    userId: req.user?.uid,
                });
                res.status(400).json({
                    success: false,
                    message: 'File content does not match declared type. Possible file tampering.',
                });
                return;
            }
        }
    }

    // Sanitize filename
    file.originalname = file.originalname
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .substring(0, 255);

    next();
}

/**
 * Content Security Policy for production.
 * Stricter than the default Helmet CSP.
 */
export const productionCSP = {
    directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'strict-dynamic'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        imgSrc: ["'self'", "data:", "https://firebasestorage.googleapis.com", "https://*.googleusercontent.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        connectSrc: [
            "'self'",
            "https://*.firebaseio.com",
            "https://*.googleapis.com",
            "https://identitytoolkit.googleapis.com",
            "https://securetoken.googleapis.com",
        ],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'", "https://sandbox.payhere.lk", "https://www.payhere.lk"],
        upgradeInsecureRequests: [],
    },
};
