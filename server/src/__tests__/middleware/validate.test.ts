import { Request, Response, NextFunction } from 'express';
import { validateBody, sanitizeBody } from '../../middleware/validate';

const mockRequest = (body: Record<string, unknown> = {}): Request => ({
    body,
} as Request);

const mockResponse = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnThis();
    res.json = jest.fn().mockReturnThis();
    return res;
};

const mockNext: NextFunction = jest.fn();

describe('validate middleware', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('validateBody', () => {
        it('should call next() when all required fields are present', () => {
            const middleware = validateBody(['email', 'name']);
            const req = mockRequest({ email: 'test@test.com', name: 'John' });
            const res = mockResponse();

            middleware(req, res, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect(res.status).not.toHaveBeenCalled();
        });

        it('should return 400 when required fields are missing', () => {
            const middleware = validateBody(['email', 'name', 'phone']);
            const req = mockRequest({ email: 'test@test.com' });
            const res = mockResponse();

            middleware(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                    message: expect.stringContaining('name'),
                })
            );
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should treat empty string as missing', () => {
            const middleware = validateBody(['email']);
            const req = mockRequest({ email: '' });
            const res = mockResponse();

            middleware(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should treat null as missing', () => {
            const middleware = validateBody(['email']);
            const req = mockRequest({ email: null });
            const res = mockResponse();

            middleware(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should pass with no required fields', () => {
            const middleware = validateBody([]);
            const req = mockRequest({});
            const res = mockResponse();

            middleware(req, res, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });
    });

    describe('sanitizeBody', () => {
        it('should sanitize HTML from string fields', () => {
            const req = mockRequest({
                name: '<script>alert("xss")</script>John',
                email: 'test@test.com',
            });
            const res = mockResponse();

            sanitizeBody(req, res, mockNext);

            expect(req.body.name).not.toContain('<script>');
            expect(req.body.email).toBe('test@test.com');
            expect(mockNext).toHaveBeenCalled();
        });

        it('should sanitize nested objects', () => {
            const req = mockRequest({
                address: {
                    city: '<b>Colombo</b>',
                    line: 'Normal text',
                },
            });
            const res = mockResponse();

            sanitizeBody(req, res, mockNext);

            expect(req.body.address.city).not.toContain('<b>');
            expect(req.body.address.line).toBe('Normal text');
        });

        it('should sanitize arrays', () => {
            const req = mockRequest({
                tags: ['<img src=x onerror=alert(1)>', 'normal'],
            });
            const res = mockResponse();

            sanitizeBody(req, res, mockNext);

            expect(req.body.tags[0]).not.toContain('<img');
            expect(req.body.tags[1]).toBe('normal');
        });

        it('should handle empty body', () => {
            const req = mockRequest(undefined);
            const res = mockResponse();

            sanitizeBody(req, res, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should not modify non-string fields', () => {
            const req = mockRequest({ count: 5, active: true });
            const res = mockResponse();

            sanitizeBody(req, res, mockNext);

            expect(req.body.count).toBe(5);
            expect(req.body.active).toBe(true);
        });
    });
});
