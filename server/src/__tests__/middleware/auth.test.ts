import { Request, Response, NextFunction } from 'express';

// Mock Firebase before importing auth middleware
jest.mock('../../config/firebase', () => ({
    auth: {
        verifyIdToken: jest.fn(),
    },
    db: {
        collection: jest.fn().mockReturnValue({
            doc: jest.fn().mockReturnValue({
                get: jest.fn().mockResolvedValue({ exists: false }),
            }),
        }),
    },
}));

import { authenticate, requireAdmin, requireDriver } from '../../middleware/auth';
import { auth } from '../../config/firebase';

type MockAuthUser = { uid: string; email: string; role?: string; emailVerified?: boolean } | undefined;

const mockRequest = (headers: Record<string, string> = {}, user?: MockAuthUser): Request => {
    const req = {
        headers,
        user,
    } as unknown as Request;
    return req;
};

const mockResponse = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnThis();
    res.json = jest.fn().mockReturnThis();
    res.setHeader = jest.fn().mockReturnThis();
    return res;
};

describe('auth middleware', () => {
    let mockNext: NextFunction;

    beforeEach(() => {
        jest.clearAllMocks();
        mockNext = jest.fn();
    });

    describe('authenticate', () => {
        it('should reject missing token in development when fallback flag is disabled', async () => {
            const originalNodeEnv = process.env.NODE_ENV;
            const originalFallbackFlag = process.env.ENABLE_DEV_AUTH_FALLBACK;
            process.env.NODE_ENV = 'development';
            process.env.ENABLE_DEV_AUTH_FALLBACK = 'false';

            const req = mockRequest({});
            const res = mockResponse();

            await authenticate(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();

            process.env.NODE_ENV = originalNodeEnv;
            process.env.ENABLE_DEV_AUTH_FALLBACK = originalFallbackFlag;
        });

        it('should allow mock user in development only when fallback flag is enabled', async () => {
            const originalNodeEnv = process.env.NODE_ENV;
            const originalFallbackFlag = process.env.ENABLE_DEV_AUTH_FALLBACK;
            process.env.NODE_ENV = 'development';
            process.env.ENABLE_DEV_AUTH_FALLBACK = 'true';

            const req = mockRequest({});
            const res = mockResponse();

            await authenticate(req, res, mockNext);

            expect(req.user).toEqual({
                uid: 'dev-user-001',
                email: 'dev@veggie-ecom.lk',
                role: 'customer',
                emailVerified: true,
            });
            expect(mockNext).toHaveBeenCalled();

            process.env.NODE_ENV = originalNodeEnv;
            process.env.ENABLE_DEV_AUTH_FALLBACK = originalFallbackFlag;
        });

        it('should reject requests without auth header in production', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            const req = mockRequest({});
            const res = mockResponse();

            await authenticate(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                    message: expect.stringContaining('Authentication required'),
                })
            );
            expect(mockNext).not.toHaveBeenCalled();

            process.env.NODE_ENV = originalEnv;
        });

        it('should reject empty token', async () => {
            const req = mockRequest({ authorization: 'Bearer ' });
            const res = mockResponse();

            await authenticate(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should reject non-JWT token in production', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            const req = mockRequest({ authorization: 'Bearer plain-uid-token' });
            const res = mockResponse();

            await authenticate(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: expect.stringContaining('Invalid authentication token format'),
                })
            );

            process.env.NODE_ENV = originalEnv;
        });

        it('should verify valid JWT token', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            (auth.verifyIdToken as jest.Mock).mockResolvedValue({
                uid: 'user-123',
                email: 'test@test.com',
                role: 'customer',
                email_verified: true,
                iat: Math.floor(Date.now() / 1000),
            });

            const req = mockRequest({ authorization: 'Bearer header.payload.signature' });
            const res = mockResponse();

            await authenticate(req, res, mockNext);

            expect(auth.verifyIdToken).toHaveBeenCalledWith('header.payload.signature');
            expect(req.user).toEqual({
                uid: 'user-123',
                email: 'test@test.com',
                role: 'customer',
                emailVerified: true,
            });
            expect(mockNext).toHaveBeenCalled();

            process.env.NODE_ENV = originalEnv;
        });

        it('should handle Firebase auth errors in production', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            (auth.verifyIdToken as jest.Mock).mockRejectedValue(new Error('Token expired'));

            const req = mockRequest({ authorization: 'Bearer header.payload.signature' });
            const res = mockResponse();

            await authenticate(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();

            process.env.NODE_ENV = originalEnv;
        });
    });

    describe('requireAdmin', () => {
        it('should allow admin users', () => {
            const req = mockRequest({}, { uid: '1', email: 'admin@test.com', role: 'admin' });
            const res = mockResponse();

            requireAdmin(req, res, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should reject non-admin users', () => {
            const req = mockRequest({}, { uid: '1', email: 'user@test.com', role: 'customer' });
            const res = mockResponse();

            requireAdmin(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                    message: expect.stringContaining('Admin privileges required'),
                })
            );
        });

        it('should reject when no user is set', () => {
            const req = mockRequest({});
            const res = mockResponse();

            requireAdmin(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(403);
        });
    });

    describe('requireDriver', () => {
        it('should allow driver users', () => {
            const req = mockRequest({}, { uid: '1', email: 'driver@test.com', role: 'driver' });
            const res = mockResponse();

            requireDriver(req, res, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should allow admin users to access driver routes', () => {
            const req = mockRequest({}, { uid: '1', email: 'admin@test.com', role: 'admin' });
            const res = mockResponse();

            requireDriver(req, res, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should reject customer users', () => {
            const req = mockRequest({}, { uid: '1', email: 'user@test.com', role: 'customer' });
            const res = mockResponse();

            requireDriver(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(403);
        });
    });
});
