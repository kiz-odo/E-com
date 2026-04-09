// Mock Firebase before importing anything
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
            orderBy: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            get: jest.fn(),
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
import { db } from '../../config/firebase';

import {
    getProducts,
    getProductById,
    searchProducts,
    createProduct,
} from '../../controllers/product.controller';

const mockRequest = (overrides: Partial<Request> = {}): Request => {
    return {
        user: { uid: 'admin-001', email: 'admin@test.com', role: 'admin' },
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

describe('Product Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getProducts', () => {
        it('should return products list', async () => {
            const products = [
                { id: 'p1', data: () => ({ name_en: 'Carrots', basePrice: 200, isActive: true }) },
                { id: 'p2', data: () => ({ name_en: 'Tomatoes', basePrice: 150, isActive: true }) },
            ];

            const mockCollection = {
                where: jest.fn().mockReturnThis(),
                orderBy: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                get: jest.fn().mockResolvedValue({
                    docs: products,
                    size: 2,
                }),
            };
            (db.collection as jest.Mock).mockReturnValue(mockCollection);

            const req = mockRequest({ query: {} });
            const res = mockResponse();

            await getProducts(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ success: true })
            );
        });
    });

    describe('getProductById', () => {
        it('should return 404 for non-existent product', async () => {
            const mockGet = jest.fn().mockResolvedValue({ exists: false });
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({ get: mockGet }),
            });

            const req = mockRequest({ params: { id: 'nonexistent' } });
            const res = mockResponse();

            await getProductById(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should return product data when found', async () => {
            const productData = {
                name_en: 'Carrots',
                basePrice: 200,
                isActive: true,
            };
            const mockGet = jest.fn().mockResolvedValue({
                exists: true,
                id: 'p1',
                data: () => productData,
            });
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({ get: mockGet }),
            });

            const req = mockRequest({ params: { id: 'p1' } });
            const res = mockResponse();

            await getProductById(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                })
            );
        });
    });

    describe('searchProducts', () => {
        it('should return 400 when search query is missing', async () => {
            const req = mockRequest({ query: {} });
            const res = mockResponse();

            await searchProducts(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return matching products', async () => {
            const products = [
                { id: 'p1', data: () => ({ name_en: 'Carrots', searchTerms: ['carrot'] }) },
            ];

            const mockCollection = {
                where: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                get: jest.fn().mockResolvedValue({
                    docs: products,
                    size: 1,
                }),
            };
            (db.collection as jest.Mock).mockReturnValue(mockCollection);

            const req = mockRequest({ query: { q: 'carrot' } });
            const res = mockResponse();

            await searchProducts(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
        });
    });

    describe('createProduct', () => {
        it('should return 400 if required fields are missing', async () => {
            const req = mockRequest({ body: {} });
            const res = mockResponse();

            await createProduct(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should create product with valid input', async () => {
            const mockSet = jest.fn().mockResolvedValue(undefined);
            (db.collection as jest.Mock).mockReturnValue({
                doc: jest.fn().mockReturnValue({ set: mockSet }),
            });

            const req = mockRequest({
                body: {
                    name_en: 'Fresh Carrots',
                    name_si: 'නැවුම් කැරට්',
                    categoryId: 'cat-001',
                    basePrice: 200,
                    stock: 100,
                    type: 'organic',
                },
            });
            const res = mockResponse();

            await createProduct(req, res);

            expect(mockSet).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ success: true })
            );
        });
    });
});
