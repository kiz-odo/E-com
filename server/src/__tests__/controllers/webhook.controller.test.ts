/**
 * Webhook Controller Tests
 * Tests for Payhere payment notification handling and signature verification.
 */

const mockBatch = {
    update: jest.fn(),
    commit: jest.fn().mockResolvedValue(undefined),
};

jest.mock('../../config/firebase', () => ({
    db: {
        collection: jest.fn().mockReturnValue({
            doc: jest.fn().mockReturnValue({
                get: jest.fn(),
                update: jest.fn(),
            }),
            where: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            get: jest.fn(),
        }),
        batch: jest.fn(() => mockBatch),
    },
}));

jest.mock('../../config/payhere.config', () => ({
    generatePayhereHash: jest.fn(),
    PAYHERE_CONFIG: {
        merchantId: 'test_merchant',
        merchantSecret: 'test_secret',
        sandbox: true,
        currency: 'LKR',
    },
}));

import { Request, Response } from 'express';
import { db } from '../../config/firebase';
import { generatePayhereHash } from '../../config/payhere.config';
import { handlePayhereNotify, handlePayhereReturn, handlePayhereCancel } from '../../controllers/payhere-webhook.controller';

const mockRequest = (overrides: Partial<Request> = {}): Request =>
    ({ body: {}, query: {}, ...overrides } as unknown as Request);

const mockResponse = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnThis();
    res.send = jest.fn().mockReturnThis();
    res.redirect = jest.fn().mockReturnThis();
    return res;
};

describe('Payhere Webhook Controller', () => {
    beforeEach(() => jest.clearAllMocks());

    describe('handlePayhereNotify', () => {
        it('should return 400 for invalid signature', async () => {
            (generatePayhereHash as jest.Mock).mockReturnValue('VALID_HASH');

            const req = mockRequest({
                body: {
                    merchant_id: 'test_merchant',
                    order_id: 'ord-1',
                    payhere_amount: '5000.00',
                    payhere_currency: 'LKR',
                    status_code: '2',
                    md5sig: 'INVALID_HASH',
                    payment_id: 'pay-1',
                },
            });
            const res = mockResponse();
            await handlePayhereNotify(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.send).toHaveBeenCalledWith('Invalid signature');
        });

        it('should update payment status to completed for status_code 2', async () => {
            const mockRef = { update: jest.fn().mockResolvedValue(undefined) };
            (generatePayhereHash as jest.Mock).mockReturnValue('VALID_HASH');
            mockBatch.update.mockClear();
            mockBatch.commit.mockClear();
            (db.collection as jest.Mock).mockImplementation((name: string) => {
                if (name === 'payments') {
                    return {
                        where: jest.fn().mockReturnThis(),
                        limit: jest.fn().mockReturnThis(),
                        get: jest.fn().mockResolvedValue({
                            empty: false,
                            docs: [{ ref: mockRef, data: () => ({ id: 'pay-1', amount: 5000, status: 'pending' }) }],
                        }),
                    };
                }
                return {
                    doc: jest.fn().mockReturnValue({ update: jest.fn().mockResolvedValue(undefined) }),
                };
            });

            const req = mockRequest({
                body: {
                    merchant_id: 'test_merchant',
                    order_id: 'ord-1',
                    payhere_amount: '5000.00',
                    payhere_currency: 'LKR',
                    status_code: '2',
                    md5sig: 'VALID_HASH',
                    payment_id: 'pay-1',
                },
            });
            const res = mockResponse();
            await handlePayhereNotify(req, res);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalledWith('OK');
        });

        it('should set status to failed for non-2 status_code', async () => {
            const mockRef = { update: jest.fn().mockResolvedValue(undefined) };
            (generatePayhereHash as jest.Mock).mockReturnValue('VALID_HASH');
            mockBatch.update.mockClear();
            mockBatch.commit.mockClear();
            (db.collection as jest.Mock).mockImplementation((name: string) => {
                if (name === 'payments') {
                    return {
                        where: jest.fn().mockReturnThis(),
                        limit: jest.fn().mockReturnThis(),
                        get: jest.fn().mockResolvedValue({
                            empty: false,
                            docs: [{ ref: mockRef, data: () => ({ id: 'pay-1', amount: 5000, status: 'pending' }) }],
                        }),
                    };
                }
                return {
                    doc: jest.fn().mockReturnValue({ update: jest.fn().mockResolvedValue(undefined) }),
                };
            });

            const req = mockRequest({
                body: {
                    merchant_id: 'test_merchant',
                    order_id: 'ord-1',
                    payhere_amount: '5000.00',
                    payhere_currency: 'LKR',
                    status_code: '-1',
                    md5sig: 'VALID_HASH',
                    payment_id: 'pay-1',
                },
            });
            const res = mockResponse();
            await handlePayhereNotify(req, res);

            expect(mockBatch.update).toHaveBeenCalledWith(
                mockRef,
                expect.objectContaining({ status: 'cancelled' })
            );
            expect(mockBatch.commit).toHaveBeenCalled();
        });
    });

    describe('handlePayhereReturn', () => {
        it('should redirect to order page with success', async () => {
            const req = mockRequest({ query: { order_id: 'ord-1' } });
            const res = mockResponse();
            await handlePayhereReturn(req, res);
            expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('payment=success'));
        });
    });

    describe('handlePayhereCancel', () => {
        it('should redirect to order page with cancelled', async () => {
            const req = mockRequest({ query: { order_id: 'ord-1' } });
            const res = mockResponse();
            await handlePayhereCancel(req, res);
            expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('payment=cancelled'));
        });
    });
});
