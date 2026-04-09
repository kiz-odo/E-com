import { Request, Response, NextFunction } from 'express';
import { AppError, errorHandler, notFoundHandler } from '../../middleware/errorHandler';

const mockResponse = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnThis();
    res.json = jest.fn().mockReturnThis();
    return res;
};

const mockRequest = (method = 'GET', path = '/test'): Request => ({
    method,
    path,
} as Request);

const mockNext: NextFunction = jest.fn();

describe('errorHandler middleware', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('AppError', () => {
        it('should create error with message and status code', () => {
            const error = new AppError('Not found', 404);
            expect(error.message).toBe('Not found');
            expect(error.statusCode).toBe(404);
            expect(error.name).toBe('AppError');
        });

        it('should default to 500 status code', () => {
            const error = new AppError('Server error');
            expect(error.statusCode).toBe(500);
        });

        it('should be an instance of Error', () => {
            const error = new AppError('test');
            expect(error).toBeInstanceOf(Error);
        });
    });

    describe('errorHandler', () => {
        it('should handle AppError with correct status code', () => {
            const err = new AppError('Bad request', 400);
            const req = mockRequest();
            const res = mockResponse();

            errorHandler(err, req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                    message: 'Bad request',
                })
            );
        });

        it('should handle generic Error with 500 status', () => {
            const err = new Error('Something broke');
            const req = mockRequest();
            const res = mockResponse();

            errorHandler(err, req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(500);
        });

        it('should hide error details in production', () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            const err = new Error('Internal details');
            const req = mockRequest();
            const res = mockResponse();

            errorHandler(err, req, res, mockNext);

            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: 'An unexpected error occurred',
                })
            );
            expect(res.json).toHaveBeenCalledWith(
                expect.not.objectContaining({ stack: expect.anything() })
            );

            process.env.NODE_ENV = originalEnv;
        });

        it('should include stack trace in non-production', () => {
            process.env.NODE_ENV = 'test';

            const err = new Error('Debug info');
            const req = mockRequest();
            const res = mockResponse();

            errorHandler(err, req, res, mockNext);

            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    stack: expect.any(String),
                })
            );
        });
    });

    describe('notFoundHandler', () => {
        it('should return 404 with message', () => {
            const req = mockRequest();
            const res = mockResponse();

            notFoundHandler(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: 'The requested resource was not found.',
            });
        });
    });
});
