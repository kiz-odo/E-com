/**
 * Payment Controller Tests
 * Tests for COD, bank transfer, online payment processing, and verification.
 */

jest.mock('../../config/firebase', () => ({
    auth: { verifyIdToken: jest.fn() },
    db: {
        collection: jest.fn().mockReturnValue({
            doc: jest.fn().mockReturnValue({
                get: jest.fn(),
                set: jest.fn(),
                update: jest.fn(),
            }),
            where: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            get: jest.fn().mockResolvedValue({ empty: true, docs: [] }),
        }),
        batch: jest.fn().mockReturnValue({
            set: jest.fn(),
            update: jest.fn(),
            commit: jest.fn().mockResolvedValue(undefined),
        }),
    },
}));

import { Request, Response } from 'express';
import { db } from '../../config/firebase';
import { processCOD, processBankTransfer, processOnlinePayment, verifyPayment, getPaymentByOrder } from '../../controllers/payment.controller';

const mockRequest = (overrides: Partial<Request> = {}): Request =>
    ({
        user: { uid: 'user-001', email: 'test@test.com', role: 'customer' },
        body: {},
        params: {},
        query: {},
        ...overrides,
    } as unknown as Request);

const mockResponse = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnThis();
    res.json = jest.fn().mockReturnThis();
    return res;
};

describe('Payment Controller', () => {
    beforeEach(() => jest.clearAllMocks());

    describe('processCOD', () => {
        it('should return 400 if orderId is missing', async () => {
            const req = mockRequest({ body: {} });
            const res = mockResponse();
            await processCOD(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 404 if order not found', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({ exists: false }),
                }),
                where: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                get: jest.fn().mockResolvedValue({ empty: true }),
            });

            const req = mockRequest({ body: { orderId: 'nonexistent' } });
            const res = mockResponse();
            await processCOD(req, res);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should return 400 if payment method is not COD', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({
                        exists: true,
                        data: () => ({ userId: 'user-001', paymentMethod: 'online', totalAmount: 5000 }),
                    }),
                }),
                where: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                get: jest.fn().mockResolvedValue({ empty: true }),
            });

            const req = mockRequest({ body: { orderId: 'ord-1' } });
            const res = mockResponse();
            await processCOD(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 403 if user does not own the order', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({
                        exists: true,
                        data: () => ({ userId: 'other-user', paymentMethod: 'cod', totalAmount: 5000 }),
                    }),
                }),
                where: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                get: jest.fn().mockResolvedValue({ empty: true }),
            });

            const req = mockRequest({ body: { orderId: 'ord-1' } });
            const res = mockResponse();
            await processCOD(req, res);
            expect(res.status).toHaveBeenCalledWith(403);
        });
    });

    describe('processBankTransfer', () => {
        it('should return 400 if orderId is missing', async () => {
            const req = mockRequest({ body: {} });
            const res = mockResponse();
            await processBankTransfer(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });
    });

    describe('processOnlinePayment', () => {
        const originalOnlinePaymentsFlag = process.env.ENABLE_ONLINE_PAYMENTS;

        beforeEach(() => {
            process.env.ENABLE_ONLINE_PAYMENTS = 'true';
        });

        afterAll(() => {
            process.env.ENABLE_ONLINE_PAYMENTS = originalOnlinePaymentsFlag;
        });

        it('should return 503 when online payments are disabled', async () => {
            process.env.ENABLE_ONLINE_PAYMENTS = 'false';

            const req = mockRequest({ body: { orderId: 'ord-1' } });
            const res = mockResponse();
            await processOnlinePayment(req, res);
            expect(res.status).toHaveBeenCalledWith(503);
        });

        it('should return 400 if orderId is missing', async () => {
            const req = mockRequest({ body: {} });
            const res = mockResponse();
            await processOnlinePayment(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 404 if order does not exist', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({ exists: false }),
                }),
                where: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                get: jest.fn().mockResolvedValue({ empty: true }),
            });

            const req = mockRequest({ body: { orderId: 'ord-missing' } });
            const res = mockResponse();
            await processOnlinePayment(req, res);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should return 400 if order payment method is not online', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({
                        exists: true,
                        data: () => ({ userId: 'user-001', paymentMethod: 'cod', totalAmount: 5000 }),
                    }),
                }),
                where: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                get: jest.fn().mockResolvedValue({ empty: true }),
            });

            const req = mockRequest({ body: { orderId: 'ord-1' } });
            const res = mockResponse();
            await processOnlinePayment(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });
    });

    describe('verifyPayment', () => {
        it('should return 400 for invalid status', async () => {
            const req = mockRequest({ params: { id: 'pay-1' }, body: { status: 'invalid' } });
            const res = mockResponse();
            await verifyPayment(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 404 if payment not found', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({ exists: false }),
                }),
            });

            const req = mockRequest({ params: { id: 'nonexistent' }, body: { status: 'completed' } });
            const res = mockResponse();
            await verifyPayment(req, res);
            expect(res.status).toHaveBeenCalledWith(404);
        });
    });

    describe('getPaymentByOrder', () => {
        it('should return 404 if order not found', async () => {
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({
                    get: jest.fn().mockResolvedValue({ exists: false }),
                }),
                where: jest.fn().mockReturnThis(),
                get: jest.fn().mockResolvedValue({ empty: true, docs: [] }),
            });

            const req = mockRequest({ params: { orderId: 'nonexistent' } });
            const res = mockResponse();
            await getPaymentByOrder(req, res);
            expect(res.status).toHaveBeenCalledWith(404);
        });
    });
});
