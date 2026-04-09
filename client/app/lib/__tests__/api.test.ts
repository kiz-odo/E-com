import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;
process.env.NEXT_PUBLIC_API_URL = '/api';

// Import after mock
import api from '@/app/lib/api';

describe('ApiClient', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        api.setToken(null);
    });

    it('should make GET request correctly', async () => {
        mockFetch.mockResolvedValueOnce({
            headers: { get: () => 'application/json' },
            json: () => Promise.resolve({ success: true, message: 'OK', data: [] }),
        });

        const result = await api.get('/products');

        expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining('/api/products'), expect.objectContaining({
            method: 'GET',
        }));
        expect(result.success).toBe(true);
    });

    it('should make POST request with body', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            headers: { get: () => 'application/json' },
            json: () => Promise.resolve({ success: true, message: 'CSRF', data: { csrfToken: 'csrf-123' } }),
        });
        mockFetch.mockResolvedValueOnce({
            headers: { get: () => 'application/json' },
            json: () => Promise.resolve({ success: true, message: 'Created', data: { id: '1' } }),
        });

        const result = await api.post('/auth/register', { email: 'test@test.com', name: 'Test' });

        expect(mockFetch.mock.calls[0][0]).toContain('/api/csrf-token');
        expect(mockFetch).toHaveBeenNthCalledWith(2, expect.stringContaining('/api/auth/register'), expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({ email: 'test@test.com', name: 'Test' }),
        }));
        expect(result.success).toBe(true);
    });

    it('should include Authorization header when token is set', async () => {
        api.setToken('test-token-123');

        mockFetch.mockResolvedValueOnce({
            headers: { get: () => 'application/json' },
            json: () => Promise.resolve({ success: true, message: 'OK', data: {} }),
        });

        await api.get('/auth/profile');

        const calledHeaders = mockFetch.mock.calls[0][1].headers as Headers;
        expect(calledHeaders.get('Authorization')).toBe('Bearer test-token-123');
    });

    it('should not include Authorization header when no token', async () => {
        mockFetch.mockResolvedValueOnce({
            headers: { get: () => 'application/json' },
            json: () => Promise.resolve({ success: true, message: 'OK', data: [] }),
        });

        await api.get('/products');

        const calledHeaders = mockFetch.mock.calls[0][1].headers as Headers;
        expect(calledHeaders.get('Authorization')).toBeNull();
    });

    it('should handle network errors gracefully', async () => {
        mockFetch.mockRejectedValueOnce(new Error('Network error'));

        const result = await api.get('/products');

        expect(result.success).toBe(false);
        expect(result.message).toContain('Network error');
    });

    it('should handle non-JSON responses', async () => {
        mockFetch.mockResolvedValueOnce({
            status: 502,
            headers: { get: () => 'text/html' },
        });

        const result = await api.get('/products');

        expect(result.success).toBe(false);
        expect(result.message).toContain('Network response was not ok');
    });

    it('should make PUT request correctly', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            headers: { get: () => 'application/json' },
            json: () => Promise.resolve({ csrfToken: 'csrf-123' }),
        });
        mockFetch.mockResolvedValueOnce({
            headers: { get: () => 'application/json' },
            json: () => Promise.resolve({ success: true, message: 'Updated' }),
        });

        await api.put('/auth/profile', { name: 'New Name' });

        const lastPutCall = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
        expect(lastPutCall[0]).toContain('/api/auth/profile');
        expect(lastPutCall[1]).toEqual(expect.objectContaining({
            method: 'PUT',
        }));
    });

    it('should make DELETE request correctly', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            headers: { get: () => 'application/json' },
            json: () => Promise.resolve({ csrfToken: 'csrf-123' }),
        });
        mockFetch.mockResolvedValueOnce({
            headers: { get: () => 'application/json' },
            json: () => Promise.resolve({ success: true, message: 'Deleted' }),
        });

        await api.delete('/auth/address/123');

        const lastDeleteCall = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
        expect(lastDeleteCall[0]).toContain('/api/auth/address/123');
        expect(lastDeleteCall[1]).toEqual(expect.objectContaining({
            method: 'DELETE',
        }));
    });
});
