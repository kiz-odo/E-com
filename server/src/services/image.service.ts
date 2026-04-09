import logger from '../config/logger';

/**
 * Image Optimization Service using Sharp.
 * Resize, compress, and convert product images for optimal delivery.
 */

interface OptimizeOptions {
    width?: number;
    height?: number;
    quality?: number;
    format?: 'webp' | 'jpeg' | 'png';
}

interface OptimizeResult {
    buffer: Buffer;
    contentType: string;
    originalSize: number;
    optimizedSize: number;
    savings: string;
}

const DEFAULT_OPTIONS: OptimizeOptions = {
    width: 800,
    quality: 80,
    format: 'webp',
};

/**
 * Optimize an image buffer.
 */
export async function optimizeImage(
    buffer: Buffer,
    options: OptimizeOptions = {},
): Promise<OptimizeResult> {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const originalSize = buffer.length;

    try {
        const sharp = (await import('sharp')).default;
        let pipeline = sharp(buffer);

        // Resize if dimensions specified
        if (opts.width || opts.height) {
            pipeline = pipeline.resize(opts.width, opts.height, {
                fit: 'inside',
                withoutEnlargement: true,
            });
        }

        // Convert format and compress
        switch (opts.format) {
            case 'webp':
                pipeline = pipeline.webp({ quality: opts.quality });
                break;
            case 'jpeg':
                pipeline = pipeline.jpeg({ quality: opts.quality, mozjpeg: true });
                break;
            case 'png':
                pipeline = pipeline.png({ quality: opts.quality, compressionLevel: 8 });
                break;
        }

        const optimized = await pipeline.toBuffer();
        const savings = ((1 - optimized.length / originalSize) * 100).toFixed(1);

        logger.debug('Image optimized', {
            originalSize,
            optimizedSize: optimized.length,
            savings: `${savings}%`,
            format: opts.format,
        });

        const contentTypeMap: Record<string, string> = {
            webp: 'image/webp',
            jpeg: 'image/jpeg',
            png: 'image/png',
        };

        return {
            buffer: optimized,
            contentType: contentTypeMap[opts.format || 'webp'],
            originalSize,
            optimizedSize: optimized.length,
            savings: `${savings}%`,
        };
    } catch (error: unknown) {
        logger.warn('Image optimization failed, returning original', {
            error: error instanceof Error ? error.message : String(error),
        });
        return {
            buffer,
            contentType: 'image/jpeg',
            originalSize,
            optimizedSize: originalSize,
            savings: '0%',
        };
    }
}

/**
 * Generate thumbnail from an image.
 */
export async function generateThumbnail(
    buffer: Buffer,
    size: number = 200,
): Promise<OptimizeResult> {
    return optimizeImage(buffer, {
        width: size,
        height: size,
        quality: 70,
        format: 'webp',
    });
}

/**
 * Generate multiple sizes for responsive images.
 */
export async function generateResponsiveSizes(
    buffer: Buffer,
): Promise<{ sm: OptimizeResult; md: OptimizeResult; lg: OptimizeResult }> {
    const [sm, md, lg] = await Promise.all([
        optimizeImage(buffer, { width: 400, quality: 75, format: 'webp' }),
        optimizeImage(buffer, { width: 800, quality: 80, format: 'webp' }),
        optimizeImage(buffer, { width: 1200, quality: 85, format: 'webp' }),
    ]);

    return { sm, md, lg };
}
