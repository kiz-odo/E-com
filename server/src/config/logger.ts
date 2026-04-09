import winston from 'winston';

const { combine, timestamp, printf, colorize, json, errors } = winston.format;

/**
 * Production format: structured JSON for log aggregation (ELK, CloudWatch, etc.)
 */
const productionFormat = combine(
    timestamp({ format: 'ISO' }),
    errors({ stack: true }),
    json(),
);

/**
 * Development format: colorized, human-readable output
 */
const devFormat = combine(
    colorize({ all: true }),
    timestamp({ format: 'HH:mm:ss' }),
    errors({ stack: true }),
    printf(({ level, message, timestamp: ts, stack, ...meta }) => {
        const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
        if (stack) {
            return `${ts} ${level}: ${message}\n${stack}${metaStr}`;
        }
        return `${ts} ${level}: ${message}${metaStr}`;
    }),
);

const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

/**
 * Winston logger instance.
 * 
 * Production: JSON format, info level, file transport for errors
 * Development: Colorized console, debug level
 * Test: Silent
 */
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug'),
    format: isProduction ? productionFormat : devFormat,
    defaultMeta: { service: 'veggie-ecom-api' },
    transports: [
        // Console transport (always active except in test)
        new winston.transports.Console({
            silent: isTest,
        }),
        // File transport for errors in production
        ...(isProduction ? [
            new winston.transports.File({
                filename: 'logs/error.log',
                level: 'error',
                maxsize: 5 * 1024 * 1024, // 5MB
                maxFiles: 5,
            }),
            new winston.transports.File({
                filename: 'logs/combined.log',
                maxsize: 10 * 1024 * 1024, // 10MB
                maxFiles: 3,
            }),
        ] : []),
    ],
});

export default logger;
