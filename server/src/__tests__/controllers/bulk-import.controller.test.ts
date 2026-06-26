// Mock Firebase before importing the controller
const mockCommit = jest.fn().mockResolvedValue(undefined);
const mockBatchSet = jest.fn();

jest.mock('../../config/firebase', () => ({
    auth: { verifyIdToken: jest.fn() },
    db: {
        collection: jest.fn().mockReturnValue({
            doc: jest.fn((id?: string) => ({ id: id || 'mock-doc' })),
        }),
        batch: jest.fn(() => ({
            set: mockBatchSet,
            update: jest.fn(),
            commit: mockCommit,
        })),
    },
}));

import { Request, Response } from 'express';
import { db } from '../../config/firebase';
import { bulkImportProducts } from '../../controllers/product.controller';

const mockRequest = (body: unknown): Request => ({
    user: { uid: 'admin-001', email: 'admin@test.com', role: 'admin' },
    body,
    params: {},
    query: {},
    headers: {},
} as unknown as Request);

const mockResponse = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnThis();
    res.json = jest.fn().mockReturnThis();
    return res;
};

describe('bulkImportProducts', () => {
    beforeEach(() => jest.clearAllMocks());

    it('rejects when neither csv nor products is provided', async () => {
        const res = mockResponse();
        await bulkImportProducts(mockRequest({}), res);
        expect(res.status).toHaveBeenCalledWith(400);
        expect(db.batch).not.toHaveBeenCalled();
    });

    it('imports valid products from CSV', async () => {
        const csv = 'name_en,name_si,categoryId,basePrice,stock\nCarrot,කැරට්,cat1,350,100\nTomato,තක්කාලි,cat1,150,50';
        const res = mockResponse();
        await bulkImportProducts(mockRequest({ csv }), res);

        expect(res.status).toHaveBeenCalledWith(201);
        expect(mockBatchSet).toHaveBeenCalledTimes(2);
        expect(mockCommit).toHaveBeenCalledTimes(1);
    });

    it('rejects the whole import if any row is invalid (all-or-nothing)', async () => {
        // Second row is missing the required name_si
        const csv = 'name_en,name_si,categoryId,basePrice,stock\nCarrot,කැරට්,cat1,350,100\nTomato,,cat1,150,50';
        const res = mockResponse();
        await bulkImportProducts(mockRequest({ csv }), res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(mockCommit).not.toHaveBeenCalled();
    });

    it('rejects negative prices', async () => {
        const csv = 'name_en,name_si,categoryId,basePrice,stock\nCarrot,කැරට්,cat1,-5,100';
        const res = mockResponse();
        await bulkImportProducts(mockRequest({ csv }), res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(mockCommit).not.toHaveBeenCalled();
    });

    it('accepts a products array and splits pipe-separated lists', async () => {
        const res = mockResponse();
        await bulkImportProducts(mockRequest({
            products: [
                { name_en: 'Spinach', name_si: 'නිවිති', categoryId: 'cat1', basePrice: 200, stock: 30, badges: 'best_seller|organic' },
            ],
        }), res);

        expect(res.status).toHaveBeenCalledWith(201);
        expect(mockBatchSet).toHaveBeenCalledTimes(1);
        const written = mockBatchSet.mock.calls[0][1];
        expect(written.badges).toEqual(['best_seller', 'organic']);
    });

    it('rejects when row count exceeds the maximum', async () => {
        const products = Array.from({ length: 501 }, (_, i) => ({
            name_en: `P${i}`, name_si: `ප${i}`, categoryId: 'cat1', basePrice: 10, stock: 1,
        }));
        const res = mockResponse();
        await bulkImportProducts(mockRequest({ products }), res);
        expect(res.status).toHaveBeenCalledWith(400);
        expect(mockCommit).not.toHaveBeenCalled();
    });
});
