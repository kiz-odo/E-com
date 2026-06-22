/**
 * Order Controller Tests
 * Tests for order creation, retrieval, status updates, and cancellation.
 */

jest.mock('../../config/firebase', () => {
    const mockTransaction = {
        get: jest.fn(),
        set: jest.fn(),
        update: jest.fn(),
    };
    return {
        auth: { verifyIdToken: jest.fn() },
        db: {
            collection: jest.fn().mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn(),
                    set: jest.fn(),
                    update: jest.fn(),
                }),
                where: jest.fn().mockReturnThis(),
                orderBy: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                startAfter: jest.fn().mockReturnThis(),
                get: jest.fn().mockResolvedValue({ docs: [], size: 0, empty: true }),
            }),
            runTransaction: jest.fn((fn: (tx: typeof mockTransaction) => unknown) => fn(mockTransaction)),
        },
    };
});

jest.mock('firebase-admin', () => ({
    firestore: {
        FieldValue: { serverTimestamp: jest.fn(() => 'mock-timestamp'), increment: jest.fn((n: number) => n) },
    },
}));

import { Request, Response } from 'express';
import { db } from '../../config/firebase';
import { createOrder, getAllOrders, getOrderById, cancelOrder } from '../../controllers/order.controller';
import { AppError } from '../../middleware/errorHandler';

const mockRequest = (overrides: Partial<Request> = {}): Request =>
    ({
        user: { uid: 'user-001', email: 'test@test.com', role: 'customer' },
        body: {},
        params: {},
        query: {},
        headers: {},
        ...overrides,
    } as unknown as Request);

const mockResponse = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnThis();
    res.json = jest.fn().mockReturnThis();
    return res;
};

describe('Order Controller', () => {
    beforeEach(() => jest.clearAllMocks());

    describe('createOrder', () => {
        it('should return 401 if user is not authenticated', async () => {
            const req = mockRequest({ user: undefined });
            const res = mockResponse();
            await createOrder(req, res);
            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should return 400 if items array is empty', async () => {
            const req = mockRequest({ body: { items: [] } });
            const res = mockResponse();
            await createOrder(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 400 if required fields are missing', async () => {
            const req = mockRequest({
                body: {
                    items: [{ productId: 'p1', quantity: 1 }],
                    // missing deliverySlot, deliveryAddress, paymentMethod
                },
            });
            const res = mockResponse();
            await createOrder(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 400 for invalid delivery slot', async () => {
            const req = mockRequest({
                body: {
                    items: [{ productId: 'p1', quantity: 1 }],
                    deliverySlot: { date: '2026-03-03', slot: 'midnight' },
                    deliveryAddress: { addressLine1: '123 St', city: 'Colombo', contactPhone: '+94771234567' },
                    paymentMethod: 'cod',
                },
            });
            const res = mockResponse();
            await createOrder(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 400 for invalid payment method', async () => {
            const req = mockRequest({
                body: {
                    items: [{ productId: 'p1', quantity: 1 }],
                    deliverySlot: { date: '2026-03-03', slot: 'morning' },
                    deliveryAddress: { addressLine1: '123 St', city: 'Colombo', contactPhone: '+94771234567' },
                    paymentMethod: 'bitcoin',
                },
            });
            const res = mockResponse();
            await createOrder(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });
    });

    describe('getAllOrders', () => {
        it('should return orders (auth handled by middleware)', async () => {
            const mockDocs = [
                { data: () => ({ id: 'order-1', userId: 'user-001', status: 'pending' }) },
            ];
            const mockChain = {
                where: jest.fn().mockReturnThis(),
                orderBy: jest.fn().mockReturnThis(),
                offset: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                count: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({ data: () => ({ count: 1 }) }),
                }),
                get: jest.fn().mockResolvedValue({ docs: mockDocs, size: 1, empty: false }),
            };
            (db.collection as jest.Mock).mockReturnValue(mockChain);

            const req = mockRequest({ query: {} });
            const res = mockResponse();
            await getAllOrders(req, res);
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('regression(#5 pagination): offsets by page when no cursor is supplied', async () => {
            const mockChain = {
                where: jest.fn().mockReturnThis(),
                orderBy: jest.fn().mockReturnThis(),
                offset: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                count: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({ data: () => ({ count: 100 }) }),
                }),
                get: jest.fn().mockResolvedValue({ docs: [], size: 0, empty: true }),
            };
            (db.collection as jest.Mock).mockReturnValue(mockChain);

            const req = mockRequest({ query: { page: '3', limit: '20' } });
            const res = mockResponse();
            await getAllOrders(req, res);

            // page 3, limit 20 → skip the first 40 documents instead of repeating page 1.
            expect(mockChain.offset).toHaveBeenCalledWith(40);
        });

        it('should return orders for authenticated user', async () => {
            const mockDocs = [
                { data: () => ({ id: 'order-1', userId: 'user-001', status: 'pending' }) },
            ];
            const mockChain = {
                where: jest.fn().mockReturnThis(),
                orderBy: jest.fn().mockReturnThis(),
                offset: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                count: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({ data: () => ({ count: 1 }) }),
                }),
                get: jest.fn().mockResolvedValue({ docs: mockDocs, size: 1, empty: false }),
            };
            (db.collection as jest.Mock).mockReturnValue(mockChain);

            const req = mockRequest({ query: {} });
            const res = mockResponse();
            await getAllOrders(req, res);
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });

    describe('getOrderById', () => {
        it('should return 404 if order not found', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({ exists: false }),
                }),
            });

            const req = mockRequest({ params: { id: 'nonexistent' } });
            const res = mockResponse();
            await getOrderById(req, res);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should return 403 if user does not own the order', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({
                        exists: true,
                        data: () => ({ id: 'order-1', userId: 'other-user', status: 'pending' }),
                    }),
                }),
            });

            const req = mockRequest({ params: { id: 'order-1' } });
            const res = mockResponse();
            await getOrderById(req, res);
            expect(res.status).toHaveBeenCalledWith(403);
        });
    });

    describe('cancelOrder', () => {
        it('should return 404 for nonexistent order', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({ exists: false }),
                    update: jest.fn(),
                }),
            });

            const req = mockRequest({ params: { id: 'nonexistent' } });
            const res = mockResponse();
            await cancelOrder(req, res);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('regression(#7 leak): masks unexpected errors instead of leaking internal details', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockRejectedValue(new Error('SECRET internal firestore detail')),
                }),
            });

            const req = mockRequest({ params: { id: 'order-1' } });
            const res = mockResponse();
            await cancelOrder(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
            // Generic message only — the raw internal error must NOT reach the client.
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ message: 'Failed to cancel order' }),
            );
        });

        it('passes through AppError status/message thrown inside the transaction', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({
                        exists: true,
                        data: () => ({ id: 'order-1', userId: 'user-001', status: 'pending' }),
                    }),
                }),
            });
            (db.runTransaction as jest.Mock).mockRejectedValueOnce(new AppError('Order not found', 404));

            const req = mockRequest({ params: { id: 'order-1' } });
            const res = mockResponse();
            await cancelOrder(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ message: 'Order not found' }),
            );
        });
    });
});
