import { auth } from './firebase';
import { buildApiUrl } from './api-url';

type ApiResponse<T> = {
  success?: boolean;
  message?: string;
  data?: T;
  [key: string]: unknown;
};

let csrfToken: string | null = null;
let authToken: string | null = null;

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

async function ensureCsrfToken(forceRefresh = false) {
  if (!forceRefresh && csrfToken) return csrfToken;
  try {
    const res = await fetch(buildApiUrl('/csrf-token'), {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('Failed to fetch CSRF token');
    const data = await res.json();
    csrfToken = typeof data?.csrfToken === 'string' ? data.csrfToken : null;
    return csrfToken;
  } catch (error) {
    console.warn('Failed to fetch CSRF token', error);
    return null;
  }
}

function isCsrfError(message: string): boolean {
  return message.toLowerCase().includes('csrf');
}

async function extractErrorMessage(response: Response): Promise<string> {
  let errorMessage = 'Network response was not ok';

  try {
    const errorData = await response.clone().json();
    if (typeof errorData?.message === 'string' && errorData.message.trim()) {
      return errorData.message;
    }
  } catch {
    // Ignore JSON parse errors for edge cases
  }

  try {
    const text = await response.text();
    if (text.trim()) {
      errorMessage = text;
    }
  } catch {
    // Ignore text parse errors for edge cases
  }

  return errorMessage;
}

async function fetchWithAuth(
  endpoint: string,
  options: RequestInit = {},
  csrfRetried = false,
) {
  const headers = new Headers(options.headers || {});
  
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  } else if (auth.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  }

  const method = options.method?.toUpperCase() || 'GET';
  const isMutation = MUTATION_METHODS.has(method);

  if (isMutation) {
    const token = await ensureCsrfToken();
    if (token) headers.set('X-CSRF-Token', token);
    if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
  }

  let response: Response;
  try {
    response = await fetch(buildApiUrl(endpoint), {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch (error) {
    const message = error instanceof Error && error.message
      ? error.message
      : 'Failed to fetch';
    throw new Error(`Unable to reach API server: ${message}`);
  }

  const isOk = typeof response.ok === 'boolean'
    ? response.ok
    : (typeof response.status === 'number' ? response.status < 400 : true);

  if (response.status === 401) {
    await auth.signOut();
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
    throw new Error('Unauthorized');
  }

  if (!isOk) {
    const errorMessage = await extractErrorMessage(response);

    if (isMutation && !csrfRetried && isCsrfError(errorMessage)) {
      csrfToken = null;
      await ensureCsrfToken(true);
      return fetchWithAuth(endpoint, options, true);
    }

    throw new Error(errorMessage);
  }

  if (response.status === 204) return null;
  
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export const api = {
  ensureCsrfToken,
  fetchWithAuth,
  setToken: (token: string | null) => {
    authToken = token;
  },
  getToken: () => authToken,
  get: async <T = unknown>(endpoint: string) => {
    try {
      return await fetchWithAuth(endpoint, { method: 'GET' }) as ApiResponse<T>;
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Request failed',
      } as ApiResponse<T>;
    }
  },
  post: <T = unknown>(endpoint: string, data?: unknown) =>
    (async () => {
      try {
        return await fetchWithAuth(endpoint, {
          method: 'POST',
          body: data === undefined ? undefined : JSON.stringify(data),
        }) as ApiResponse<T>;
      } catch (error) {
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Request failed',
        } as ApiResponse<T>;
      }
    })(),
  put: <T = unknown>(endpoint: string, data?: unknown) =>
    (async () => {
      try {
        return await fetchWithAuth(endpoint, {
          method: 'PUT',
          body: data === undefined ? undefined : JSON.stringify(data),
        }) as ApiResponse<T>;
      } catch (error) {
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Request failed',
        } as ApiResponse<T>;
      }
    })(),
  delete: <T = unknown>(endpoint: string) =>
    (async () => {
      try {
        return await fetchWithAuth(endpoint, { method: 'DELETE' }) as ApiResponse<T>;
      } catch (error) {
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Request failed',
        } as ApiResponse<T>;
      }
    })(),
  products: {
    getAll: (params?: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => {
      const query = params ? new URLSearchParams(params).toString() : '';
      return fetchWithAuth(`/products${query ? `?${query}` : ''}`);
    },
    getById: (id: string) => fetchWithAuth(`/products/${id}`),
    bulkImport: (payload: { csv?: string; products?: unknown[] }) =>
      fetchWithAuth('/products/bulk-import', { method: 'POST', body: JSON.stringify(payload) }),
  },
  categories: {
    getAll: () => fetchWithAuth('/categories')
  },
  cart: {
    get: () => fetchWithAuth('/cart'),
    add: (item: { productId: string; quantity: number; weight?: string }) =>
      fetchWithAuth('/cart/add', {
        method: 'POST',
        body: JSON.stringify({ ...item, weight: item.weight || 'default' }),
      }),
    remove: (productId: string, weight: string = 'default') =>
      fetchWithAuth(`/cart/remove/${productId}/${encodeURIComponent(weight)}`, { method: 'DELETE' }),
    update: (productId: string, quantity: number, weight: string = 'default') =>
      fetchWithAuth('/cart/update', {
        method: 'PUT',
        body: JSON.stringify({ productId, quantity, weight }),
      }),
    clear: () => fetchWithAuth('/cart/clear', { method: 'DELETE' }),
  },
  orders: {
    create: (data: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => fetchWithAuth('/orders', { method: 'POST', body: JSON.stringify(data) }),
    getHistory: () => fetchWithAuth('/orders/history'),
    getAllAdmin: () => fetchWithAuth('/orders/all'),
    // Backward-compatible alias for existing callers.
    getAll: () => fetchWithAuth('/orders/history'),
    getById: (id: string) => fetchWithAuth(`/orders/${id}`),
    getTracking: (id: string) => fetchWithAuth(`/orders/${id}/tracking`)
  },
  driver: {
    getDeliveries: (status?: string) =>
      fetchWithAuth(`/driver/deliveries${status ? `?status=${encodeURIComponent(status)}` : ''}`),
    updateDeliveryStatus: (id: string, status: string) =>
      fetchWithAuth(`/driver/deliveries/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
    updateLocation: (lat: number, lng: number) =>
      fetchWithAuth('/driver/location', { method: 'PUT', body: JSON.stringify({ lat, lng }) }),
    getTodayRoute: () => fetchWithAuth('/driver/today-route'),
  },
  auth: {
    register: (data: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => fetchWithAuth('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    getProfile: () => fetchWithAuth('/auth/profile'),
    updateProfile: (data: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => fetchWithAuth('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
    logout: () => fetchWithAuth('/auth/logout', { method: 'POST' })
  },
  payments: {
    processCOD: (orderId: string) => fetchWithAuth('/payments/cod', { method: 'POST', body: JSON.stringify({ orderId }) }),
    processBankTransfer: (orderId: string, receiptUrl?: string, bankReference?: string) =>
      fetchWithAuth('/payments/bank-transfer', {
        method: 'POST',
        body: JSON.stringify({ orderId, receiptUrl, bankReference }),
      }),
    processOnline: (orderId: string) =>
      fetchWithAuth('/payments/online', {
        method: 'POST',
        body: JSON.stringify({ orderId }),
      }),
  },
  wishlist: {
    get: () => fetchWithAuth('/wishlist'),
    add: (productId: string) => fetchWithAuth('/wishlist', { method: 'POST', body: JSON.stringify({ productId }) }),
    remove: (productId: string) => fetchWithAuth(`/wishlist/${productId}`, { method: 'DELETE' })
  },
  notifications: {
    getAll: () => fetchWithAuth('/notifications'),
    markRead: (id: string) => fetchWithAuth(`/notifications/${id}/read`, { method: 'PUT' }),
    markAllRead: () => fetchWithAuth('/notifications/read-all', { method: 'PUT' })
  },
  coupons: {
    validate: (code: string, orderAmount: number) =>
      fetchWithAuth('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code, orderAmount }),
      })
  },
  loyalty: {
    getPoints: () => fetchWithAuth('/loyalty/points'),
    redeem: (points: number) => fetchWithAuth('/loyalty/redeem', { method: 'POST', body: JSON.stringify({ points }) }),
    // Backward-compatible aliases.
    getBalance: () => fetchWithAuth('/loyalty/points'),
    getHistory: () => fetchWithAuth('/loyalty/points')
  },
  delivery: {
    getAreas: () => fetchWithAuth('/delivery/areas'),
    getSlots: (date: string) => fetchWithAuth(`/delivery/slots?date=${date}`),
    getSettings: () => fetchWithAuth('/delivery/settings'),
    // Backward-compatible alias.
    getConfig: () => fetchWithAuth('/delivery/settings')
  },
  reviews: {
    getByProduct: (productId: string) => fetchWithAuth(`/reviews/product/${productId}`),
    create: (data: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => fetchWithAuth('/reviews', { method: 'POST', body: JSON.stringify(data) })
  },
  search: {
    products: (query: string, filters?: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => {
      const q = new URLSearchParams(filters ? { q: query, ...filters } : { q: query }).toString();
      return fetchWithAuth(`/search/products?${q}`);
    }
  }
};

export default api;
