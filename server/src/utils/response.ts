import { Response } from 'express';
import { ApiResponse, PaginationInfo } from '../types/common.types';

/**
 * Send a successful response
 */
export const sendSuccess = <T>(
    res: Response,
    data: T,
    message: string = 'Success',
    statusCode: number = 200,
    pagination?: PaginationInfo,
): void => {
    const response: ApiResponse<T> = {
        success: true,
        message,
        data,
        ...(pagination && { pagination }),
    };
    res.status(statusCode).json(response);
};

/**
 * Send an error response
 */
export const sendError = (
    res: Response,
    message: string = 'An error occurred',
    statusCode: number = 500,
    error?: string,
): void => {
    const response: ApiResponse = {
        success: false,
        message,
        ...(error && { error }),
    };
    res.status(statusCode).json(response);
};
