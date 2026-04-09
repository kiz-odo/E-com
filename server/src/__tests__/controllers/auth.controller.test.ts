// Mock Firebase before importing anything
jest.mock('../../config/firebase', () => ({
    auth: {
        createUser: jest.fn(),
        getUserByEmail: jest.fn(),
        verifyIdToken: jest.fn(),
        setCustomUserClaims: jest.fn(),
        generatePasswordResetLink: jest.fn(),
        generateEmailVerificationLink: jest.fn(),
    },
    db: {
        collection: jest.fn().mockReturnValue({
            doc: jest.fn().mockReturnValue({
                get: jest.fn(),
                set: jest.fn(),
                update: jest.fn(),
            }),
        }),
    },
}));

jest.mock('firebase-admin', () => ({
    firestore: {
        FieldValue: {
            serverTimestamp: jest.fn(() => 'mock-timestamp'),
        },
    },
}));

import { Request, Response } from 'express';
import { auth, db } from '../../config/firebase';

import { register, login, getProfile, sendPasswordReset } from '../../controllers/auth.controller';

const mockRequest = (overrides: Partial<Request> = {}): Request => {
    return {
        user: { uid: 'test-user-001', email: 'test@test.com', role: 'customer' },
        body: {},
        params: {},
        query: {},
        headers: {},
        ...overrides,
    } as unknown as Request;
};

const mockResponse = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnThis();
    res.json = jest.fn().mockReturnThis();
    return res;
};

describe('Auth Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('register', () => {
        it('should return 400 if required fields are missing', async () => {
            const req = mockRequest({ body: {} });
            const res = mockResponse();

            await register(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ success: false })
            );
        });

        it('should return 400 for invalid email format', async () => {
            const req = mockRequest({
                user: { uid: 'test-user-001', email: 'invalid-email', role: 'customer' },
                body: {
                    email: 'invalid-email',
                    name: 'John Doe',
                    phone: '+94771234567',
                },
            });
            const res = mockResponse();

            await register(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 400 for invalid phone', async () => {
            const req = mockRequest({
                body: {
                    email: 'test@test.com',
                    name: 'John Doe',
                    phone: '123',
                },
            });
            const res = mockResponse();

            await register(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should create user successfully with valid input', async () => {
            const mockSet = jest.fn().mockResolvedValue(undefined);
            const mockGet = jest
                .fn()
                // existingDoc: user does not exist
                .mockResolvedValueOnce({ exists: false })
                // savedDoc: user exists after set()
                .mockResolvedValueOnce({
                    data: () => ({
                        uid: 'test-user-001',
                        email: 'new@test.com',
                        name: 'John Doe',
                        phone: '+94771234567',
                        role: 'customer',
                        addresses: [],
                        loyaltyPoints: 0,
                        preferredLanguage: 'en',
                        isActive: true,
                        createdAt: 'mock-created-at',
                        updatedAt: 'mock-updated-at',
                    }),
                });

            (auth.setCustomUserClaims as jest.Mock).mockResolvedValue(undefined);

            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: mockGet,
                    set: mockSet,
                }),
            });

            const req = mockRequest({
                body: {
                    email: 'new@test.com',
                    name: 'John Doe',
                    phone: '+94771234567',
                },
            });
            const res = mockResponse();

            await register(req, res);

            expect(mockSet).toHaveBeenCalled();
            expect(auth.setCustomUserClaims).toHaveBeenCalledWith('test-user-001', { role: 'customer' });
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ success: true })
            );
        });
    });

    describe('login', () => {
        it('should return 401 if user is not authenticated', async () => {
            const req = mockRequest({ user: undefined });
            const res = mockResponse();

            await login(req, res);

            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should return 404 if user not found', async () => {
            const mockGet = jest.fn().mockResolvedValue({ exists: false });
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: mockGet,
                }),
            });

            const req = mockRequest({
                user: { uid: 'test-user-001', email: 'test@test.com', role: 'customer' },
            });
            const res = mockResponse();

            await login(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
        });
    });

    describe('getProfile', () => {
        it('should return 401 if user is not authenticated', async () => {
            const req = mockRequest({ user: undefined });
            const res = mockResponse();

            await getProfile(req, res);

            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should return user profile when authenticated', async () => {
            const profileData = {
                uid: 'test-user-001',
                email: 'test@test.com',
                firstName: 'John',
                lastName: 'Doe',
                role: 'customer',
            };
            const mockGet = jest.fn().mockResolvedValue({
                exists: true,
                data: () => profileData,
            });
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({ get: mockGet }),
            });

            const req = mockRequest();
            const res = mockResponse();

            await getProfile(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: profileData,
                })
            );
        });

        it('should return 404 if profile not found', async () => {
            const mockGet = jest.fn().mockResolvedValue({ exists: false });
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({ get: mockGet }),
            });

            const req = mockRequest();
            const res = mockResponse();

            await getProfile(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
        });
    });

    describe('sendPasswordReset', () => {
        it('should return 400 if email is missing', async () => {
            const req = mockRequest({ body: {} });
            const res = mockResponse();

            await sendPasswordReset(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 400 for invalid email', async () => {
            const req = mockRequest({ body: { email: 'not-an-email' } });
            const res = mockResponse();

            await sendPasswordReset(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should send reset email for valid request', async () => {
            (auth.generatePasswordResetLink as jest.Mock).mockResolvedValue(
                'https://reset-link.com'
            );

            const req = mockRequest({ body: { email: 'user@test.com' } });
            const res = mockResponse();

            await sendPasswordReset(req, res);

            expect(auth.generatePasswordResetLink).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ success: true })
            );
        });
    });
});
