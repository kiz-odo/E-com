import { Response } from 'express';
import { sendSuccess, sendError } from '../../utils/response';

// Mock Express response
const mockResponse = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnThis();
    res.json = jest.fn().mockReturnThis();
    return res;
};

describe('response utils', () => {
    describe('sendSuccess', () => {
        it('should send success response with data', () => {
            const res = mockResponse();
            sendSuccess(res, { id: '1', name: 'Test' }, 'Success');

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                success: true,
                message: 'Success',
                data: { id: '1', name: 'Test' },
            });
        });

        it('should send success with custom status code', () => {
            const res = mockResponse();
            sendSuccess(res, { id: '1' }, 'Created', 201);

            expect(res.status).toHaveBeenCalledWith(201);
        });

        it('should include pagination when provided', () => {
            const res = mockResponse();
            const pagination = { page: 1, limit: 10, total: 50, totalPages: 5 };
            sendSuccess(res, [], 'Success', 200, pagination);

            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ pagination })
            );
        });

        it('should use default message', () => {
            const res = mockResponse();
            sendSuccess(res, null);

            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ message: 'Success' })
            );
        });
    });

    describe('sendError', () => {
        it('should send error response', () => {
            const res = mockResponse();
            sendError(res, 'Something went wrong', 500);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: 'Something went wrong',
            });
        });

        it('should include error detail when provided', () => {
            const res = mockResponse();
            sendError(res, 'Validation failed', 400, 'email is required');

            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: 'Validation failed',
                error: 'email is required',
            });
        });

        it('should use default message and status', () => {
            const res = mockResponse();
            sendError(res);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ message: 'An error occurred' })
            );
        });
    });
});
