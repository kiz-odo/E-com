import { Request, Response, NextFunction } from 'express';
import { noSqlInjectionGuard } from '../../middleware/security';

const mockRequest = (
    body: Record<string, unknown> = {},
    query: Record<string, unknown> = {},
    params: Record<string, unknown> = {}
): Request => ({
    body,
    query,
    params,
} as Request);

const mockResponse = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnThis();
    res.json = jest.fn().mockReturnThis();
    return res;
};

const mockNext: NextFunction = jest.fn();

describe('security middleware', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('noSqlInjectionGuard', () => {
        it('should remove $ prefixed keys from body', () => {
            const req = mockRequest({ $gt: 100, name: 'test' });
            const res = mockResponse();

            noSqlInjectionGuard(req, res, mockNext);

            expect(req.body.$gt).toBeUndefined();
            expect(req.body.name).toBe('test');
            expect(mockNext).toHaveBeenCalled();
        });

        it('should remove $ prefixed keys from query', () => {
            const req = mockRequest({}, { $where: 'true', page: '1' });
            const res = mockResponse();

            noSqlInjectionGuard(req, res, mockNext);

            expect(req.query.$where).toBeUndefined();
            expect(req.query.page).toBe('1');
        });

        it('should sanitize NoSQL operators from string values', () => {
            const req = mockRequest({ filter: '$gt 100' });
            const res = mockResponse();

            noSqlInjectionGuard(req, res, mockNext);

            expect(req.body.filter).not.toContain('$gt');
        });

        it('should sanitize nested objects', () => {
            const req = mockRequest({
                nested: { $ne: null, valid: 'data' },
            });
            const res = mockResponse();

            noSqlInjectionGuard(req, res, mockNext);

            expect(req.body.nested.$ne).toBeUndefined();
            expect(req.body.nested.valid).toBe('data');
        });

        it('should not modify safe input', () => {
            const req = mockRequest(
                { email: 'user@test.com', name: 'John' },
                { page: '1', limit: '10' },
                { id: 'abc123' }
            );
            const res = mockResponse();

            noSqlInjectionGuard(req, res, mockNext);

            expect(req.body.email).toBe('user@test.com');
            expect(req.query.page).toBe('1');
            expect(req.params.id).toBe('abc123');
        });

        it('should handle empty objects', () => {
            const req = mockRequest({}, {}, {});
            const res = mockResponse();

            noSqlInjectionGuard(req, res, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });
    });
});
