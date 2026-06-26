// Mock Firebase before importing the controller
const mockGet = jest.fn();
const mockBatchUpdate = jest.fn();
const mockCommit = jest.fn().mockResolvedValue(undefined);

jest.mock('../../config/firebase', () => ({
    auth: { verifyIdToken: jest.fn() },
    db: {
        collection: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnThis(),
            get: mockGet,
        }),
        batch: jest.fn(() => ({
            update: mockBatchUpdate,
            commit: mockCommit,
        })),
    },
}));

import { Request, Response } from 'express';
import { updateLocation } from '../../controllers/driver.controller';

const mockRequest = (body: unknown, uid = 'driver-001'): Request => ({
    user: { uid, email: 'driver@test.com', role: 'driver' },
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

describe('driver updateLocation', () => {
    beforeEach(() => jest.clearAllMocks());

    it('rejects out-of-range latitude', async () => {
        const res = mockResponse();
        await updateLocation(mockRequest({ lat: 200, lng: 79 }), res);
        expect(res.status).toHaveBeenCalledWith(400);
    });

    it('rejects non-numeric coordinates', async () => {
        const res = mockResponse();
        await updateLocation(mockRequest({ lat: 'abc', lng: 79 }), res);
        expect(res.status).toHaveBeenCalledWith(400);
    });

    it('returns 200 with zero updates when no active deliveries', async () => {
        mockGet.mockResolvedValueOnce({ empty: true, size: 0, docs: [] });
        const res = mockResponse();
        await updateLocation(mockRequest({ lat: 6.9271, lng: 79.8612 }), res);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(mockCommit).not.toHaveBeenCalled();
    });

    it('writes location to all active deliveries', async () => {
        mockGet.mockResolvedValueOnce({
            empty: false,
            size: 2,
            docs: [
                { ref: { id: 'o1' } },
                { ref: { id: 'o2' } },
            ],
        });
        const res = mockResponse();
        await updateLocation(mockRequest({ lat: 6.9271, lng: 79.8612 }), res);

        expect(mockBatchUpdate).toHaveBeenCalledTimes(2);
        expect(mockCommit).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(200);
        // Verify the location payload shape on the first update
        const payload = mockBatchUpdate.mock.calls[0][1];
        expect(payload.driverLocation).toMatchObject({ lat: 6.9271, lng: 79.8612 });
        expect(typeof payload.driverLocation.updatedAt).toBe('string');
    });
});
