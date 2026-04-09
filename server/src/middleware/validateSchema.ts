/**
 * Zod-based validation middleware.
 * Replaces simple required-field checking with full schema validation.
 *
 * Usage:
 *   import { registerSchema } from '../validators/schemas';
 *   router.post('/register', validateSchema(registerSchema), controller.register);
 */
import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

function formatZodErrors(error: ZodError): { field: string; message: string }[] {
    return error.issues.map((err) => ({
        field: (err.path || []).join('.'),
        message: err.message,
    }));
}

/**
 * Validate request body against a Zod schema.
 * Returns 400 with detailed error messages on validation failure.
 */
export const validateSchema = (schema: ZodSchema) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        try {
            const result = schema.parse(req.body);
            // Replace body with parsed/cleaned data (strips unknown fields)
            req.body = result;
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                res.status(400).json({
                    success: false,
                    message: 'Validation failed',
                    errors: formatZodErrors(error),
                });
                return;
            }
            next(error);
        }
    };
};

/**
 * Validate request query parameters against a Zod schema.
 */
export const validateQuery = (schema: ZodSchema) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        try {
            const result = schema.parse(req.query);
            req.query = result as Request['query'];
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                res.status(400).json({
                    success: false,
                    message: 'Invalid query parameters',
                    errors: formatZodErrors(error),
                });
                return;
            }
            next(error);
        }
    };
};

/**
 * Validate request params against a Zod schema.
 */
export const validateParams = (schema: ZodSchema) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        try {
            const result = schema.parse(req.params);
            req.params = result as Request['params'];
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                res.status(400).json({
                    success: false,
                    message: 'Invalid path parameters',
                    errors: formatZodErrors(error),
                });
                return;
            }
            next(error);
        }
    };
};
