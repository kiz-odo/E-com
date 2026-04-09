// Mock Firebase before importing anything
jest.mock('../../config/firebase', () => ({
    auth: {
        createUser: jest.fn(),
        getUserByEmail: jest.fn(),
        verifyIdToken: jest.fn(),
        generatePasswordResetLink: jest.fn(),
        generateEmailVerificationLink: jest.fn(),
    },
    db: {
        collection: jest.fn().mockReturnValue({
            doc: jest.fn().mockReturnValue({
                get: jest.fn(),
                set: jest.fn(),
                update: jest.fn(),
                delete: jest.fn(),
            }),
            where: jest.fn().mockReturnValue({
                get: jest.fn(),
            }),
        }),
    },
}));

jest.mock('firebase-admin', () => ({
    firestore: {
        FieldValue: {
            serverTimestamp: jest.fn(() => 'mock-timestamp'),
            arrayUnion: jest.fn((...args: unknown[]) => args),
            arrayRemove: jest.fn((...args: unknown[]) => args),
        },
    },
}));

import { Request, Response } from 'express';
import { db } from '../../config/firebase';

// Import after mocks
import { getCart, addToCart, clearCart } from '../../controllers/cart.controller';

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

describe('Cart Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getCart', () => {
        it('should return 401 if user is not authenticated', async () => {
            const req = mockRequest({ user: undefined });
            const res = mockResponse();

            await getCart(req, res);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ success: false })
            );
        });

        it('should return empty cart when cart does not exist', async () => {
            const mockGet = jest.fn().mockResolvedValue({ exists: false });
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({ get: mockGet }),
            });

            const req = mockRequest();
            const res = mockResponse();

            await getCart(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: expect.objectContaining({ items: [], totalAmount: 0 }),
                })
            );
        });

        it('should return cart data when it exists', async () => {
            const cartData = {
                userId: 'test-user-001',
                items: [{ productId: 'p1', quantity: 2, totalPrice: 500 }],
                totalAmount: 500,
            };
            const mockGet = jest.fn().mockResolvedValue({
                exists: true,
                data: () => cartData,
            });
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({ get: mockGet }),
            });

            const req = mockRequest();
            const res = mockResponse();

            await getCart(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: cartData,
                })
            );
        });
    });

    describe('addToCart', () => {
        it('should return 401 if user is not authenticated', async () => {
            const req = mockRequest({ user: undefined });
            const res = mockResponse();

            await addToCart(req, res);

            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should return 400 if productId is missing', async () => {
            const req = mockRequest({ body: { quantity: 1, weight: '1kg' } });
            const res = mockResponse();

            await addToCart(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 400 if quantity is not a positive integer', async () => {
            const req = mockRequest({
                body: { productId: 'p1', quantity: -1, weight: '1kg' },
            });
            const res = mockResponse();

            await addToCart(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 400 for zero quantity', async () => {
            const req = mockRequest({
                body: { productId: 'p1', quantity: 0, weight: '1kg' },
            });
            const res = mockResponse();

            await addToCart(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 404 if product does not exist', async () => {
            const mockDocGet = jest.fn().mockResolvedValue({ exists: false });
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({ get: mockDocGet }),
            });

            const req = mockRequest({
                body: { productId: 'nonexistent', quantity: 1, weight: '1kg' },
            });
            const res = mockResponse();

            await addToCart(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
        });
    });

    describe('clearCart', () => {
        it('should return 401 if user is not authenticated', async () => {
            const req = mockRequest({ user: undefined });
            const res = mockResponse();

            await clearCart(req, res);

            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should clear the cart successfully', async () => {
            const mockDelete = jest.fn().mockResolvedValue(undefined);
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({ delete: mockDelete }),
            });

            const req = mockRequest();
            const res = mockResponse();

            await clearCart(req, res);

            expect(mockDelete).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: expect.objectContaining({ items: [], totalAmount: 0 }),
                })
            );
        });
    });
});
