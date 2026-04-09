import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApiUrl, getApiBaseUrl } from '@/app/lib/api-url';

describe('api-url', () => {
  const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;

  afterEach(() => {
    if (originalApiUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_URL;
    } else {
      process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
    }
    vi.restoreAllMocks();
  });

  it('falls back to /api when NEXT_PUBLIC_API_URL is not set', () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    expect(getApiBaseUrl()).toBe('/api');
    expect(buildApiUrl('/products')).toBe('/api/products');
  });

  it('uses relative NEXT_PUBLIC_API_URL as-is', () => {
    process.env.NEXT_PUBLIC_API_URL = '/v1/api';
    expect(getApiBaseUrl()).toBe('/v1/api');
    expect(buildApiUrl('/products')).toBe('/v1/api/products');
  });

  it('switches localhost absolute URL to same-origin /api in browser runtime', () => {
    process.env.NEXT_PUBLIC_API_URL = 'http://localhost:5000/api';
    vi.stubGlobal('window', window);
    expect(getApiBaseUrl()).toBe('/api');
    expect(buildApiUrl('/products')).toBe('/api/products');
  });

  it('keeps external absolute URL in browser runtime', () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.com/api';
    vi.stubGlobal('window', window);
    expect(getApiBaseUrl()).toBe('https://api.example.com/api');
    expect(buildApiUrl('/products')).toBe('https://api.example.com/api/products');
  });
});
