import { Request, Response, NextFunction } from 'express';

jest.mock('../../config/redis', () => ({
    blacklistTokenInRedis: jest.fn().mockResolvedValue(undefined),
    isTokenBlacklistedInRedis: jest.fn().mockResolvedValue(false),
    // requireAdmin/requireDriver re-validate the role against Firestore, cached via these.
    getFromCache: jest.fn().mockResolvedValue(null),
    setInCache: jest.fn().mockResolvedValue(undefined),
}));

// Holds the Firestore user document returned by getVerifiedUserMeta's lookup.
// Tests reassign this to control the user's current role/isActive state.
let mockUserDoc: { exists: boolean; data?: () => Record<string, unknown> } = { exists: false };

// Mock Firebase before importing auth middleware
jest.mock('../../config/firebase', () => ({
    auth: {
        verifyIdToken: jest.fn(),
    },
    db: {
        collection: jest.fn().mockReturnValue({
            doc: jest.fn().mockReturnValue({
                get: jest.fn().mockImplementation(() => Promise.resolve(mockUserDoc)),
            }),
        }),
    },
}));

import { authenticate, requireAdmin, requireDriver, requireRecentAuth } from '../../middleware/auth';
import { auth } from '../../config/firebase';
import { isTokenBlacklistedInRedis } from '../../config/redis';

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
        mockUserDoc = { exists: false };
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
        it('should allow admin users', async () => {
            // Role is re-validated against Firestore, not trusted from the token claim.
            mockUserDoc = { exists: true, data: () => ({ role: 'admin', isActive: true }) };
            const req = mockRequest({}, { uid: '1', email: 'admin@test.com', role: 'admin' });
            const res = mockResponse();

            await requireAdmin(req, res, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should reject non-admin users', async () => {
            mockUserDoc = { exists: true, data: () => ({ role: 'customer', isActive: true }) };
            const req = mockRequest({}, { uid: '1', email: 'user@test.com', role: 'customer' });
            const res = mockResponse();

            await requireAdmin(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                    message: expect.stringContaining('Admin privileges required'),
                })
            );
        });

        it('should reject when no user is set', async () => {
            const req = mockRequest({});
            const res = mockResponse();

            await requireAdmin(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(403);
        });

        it('should fail closed (503) and NOT trust the token claim when re-validation errors', async () => {
            // Firestore lookup throws → must deny rather than fall back to the (stale) token role.
            mockUserDoc = { exists: true, get data(): never { throw new Error('Firestore unavailable'); } };
            const req = mockRequest({}, { uid: '1', email: 'admin@test.com', role: 'admin' });
            const res = mockResponse();

            await requireAdmin(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(503);
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should reject deactivated admins even with a valid admin role', async () => {
            mockUserDoc = { exists: true, data: () => ({ role: 'admin', isActive: false }) };
            const req = mockRequest({}, { uid: '1', email: 'admin@test.com', role: 'admin' });
            const res = mockResponse();

            await requireAdmin(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('requireDriver', () => {
        it('should allow driver users', async () => {
            mockUserDoc = { exists: true, data: () => ({ role: 'driver', isActive: true }) };
            const req = mockRequest({}, { uid: '1', email: 'driver@test.com', role: 'driver' });
            const res = mockResponse();

            await requireDriver(req, res, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should allow admin users to access driver routes', async () => {
            mockUserDoc = { exists: true, data: () => ({ role: 'admin', isActive: true }) };
            const req = mockRequest({}, { uid: '1', email: 'admin@test.com', role: 'admin' });
            const res = mockResponse();

            await requireDriver(req, res, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should reject customer users', async () => {
            mockUserDoc = { exists: true, data: () => ({ role: 'customer', isActive: true }) };
            const req = mockRequest({}, { uid: '1', email: 'user@test.com', role: 'customer' });
            const res = mockResponse();

            await requireDriver(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(403);
        });
    });

    describe('requireRecentAuth', () => {
        it('should reject when Authorization header is missing', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            const req = mockRequest({});
            const res = mockResponse();

            await requireRecentAuth(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();

            process.env.NODE_ENV = originalEnv;
        });

        it('should reject blacklisted tokens before verifying with Firebase', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            (isTokenBlacklistedInRedis as jest.Mock).mockResolvedValueOnce(true);

            const req = mockRequest({ authorization: 'Bearer header.payload.signature' });
            const res = mockResponse();

            await requireRecentAuth(req, res, mockNext);

            expect(auth.verifyIdToken).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();

            process.env.NODE_ENV = originalEnv;
        });

        it('should call next when token is recent and not blacklisted', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            (isTokenBlacklistedInRedis as jest.Mock).mockResolvedValueOnce(false);
            (auth.verifyIdToken as jest.Mock).mockResolvedValueOnce({
                uid: 'user-1',
                auth_time: Math.floor(Date.now() / 1000) - 60,
            });

            const req = mockRequest({ authorization: 'Bearer header.payload.signature' });
            const res = mockResponse();

            await requireRecentAuth(req, res, mockNext);

            expect(mockNext).toHaveBeenCalled();

            process.env.NODE_ENV = originalEnv;
        });

        it('should return 403 when last auth is older than 5 minutes', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            (isTokenBlacklistedInRedis as jest.Mock).mockResolvedValueOnce(false);
            (auth.verifyIdToken as jest.Mock).mockResolvedValueOnce({
                uid: 'user-1',
                auth_time: Math.floor(Date.now() / 1000) - 400,
            });

            const req = mockRequest({ authorization: 'Bearer header.payload.signature' });
            const res = mockResponse();

            await requireRecentAuth(req, res, mockNext);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ code: 'REAUTH_REQUIRED' }),
            );
            expect(mockNext).not.toHaveBeenCalled();

            process.env.NODE_ENV = originalEnv;
        });
    });
});
