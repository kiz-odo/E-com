import { auth } from './firebase';
import { buildApiUrl } from './api-url';
import type {
  Product,
  Category,
  CartItem,
  Order,
  Notification,
  Combo,
  User,
} from '@/app/types';

// ─── Types ────────────────────────────────────────────────────────────

type ApiResponse<T> = {
  success?: boolean;
  message?: string;
  data?: T;
  [key: string]: unknown;
};

interface ProductSearchFilters {
  categoryId?: string;
  type?: string;
  page?: string | number;
  limit?: string | number;
  sort?: string;
  [key: string]: string | number | undefined;
}

interface CreateOrderPayload {
  items: { productId: string; quantity: number; weight?: string }[];
  deliverySlot: { date: string; slot: 'morning' | 'afternoon' | 'evening' };
  deliveryAddress: {
    addressLine1?: string;
    city?: string;
    contactPhone?: string;
    addressLine2?: string;
    postalCode?: string;
    lat?: number;
    lng?: number;
    [key: string]: unknown;
  };
  paymentMethod: 'cod' | 'bank_transfer' | 'online';
  loyaltyPointsToUse?: number;
  couponCode?: string;
  notes?: string;
}

interface RegisterPayload {
  email: string | null;
  name: string | null;
  phone: string;
  password?: string;
}

interface CreateReviewPayload {
  productId: string;
  orderId?: string;
  rating: number;
  comment?: string;
}

// ─── Internal State ───────────────────────────────────────────────────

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

// ─── Core Fetch ───────────────────────────────────────────────────────
// All methods throw on error — callers must handle exceptions.

async function fetchWithAuth(
  endpoint: string,
  options: RequestInit = {},
  csrfRetried = false,
) {
  const headers = new Headers(options.headers || {});
  let sentAuthorizationHeader = false;
  
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
    sentAuthorizationHeader = true;
  } else if (auth.currentUser) {
    try {
      const token = await auth.currentUser.getIdToken();
      authToken = token;
      headers.set('Authorization', `Bearer ${token}`);
      sentAuthorizationHeader = true;
    } catch {
      // Allow request to proceed without auth header when token refresh fails.
      // Callers using safe wrappers will receive a structured failure response.
    }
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
    if (sentAuthorizationHeader) {
      authToken = null;
      await auth.signOut();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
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

// ─── Safe Wrappers ────────────────────────────────────────────────────
// These wrappers catch errors and return { success, message } objects
// so callers that use api.get/post/put/delete never see exceptions.
// Direct fetchWithAuth callers (cart.add, orders.create, etc.) DO throw.
// This is intentional: safe wrappers are for read-heavy UI code that
// degrades gracefully; direct calls are for mutation flows where errors
// must be surfaced to the user.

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
    getAll: (params?: ProductSearchFilters) => {
      const query = params ? new URLSearchParams(
        Object.fromEntries(
          Object.entries(params)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)])
        )
      ).toString() : '';
      return api.get<Product[]>(`/products${query ? `?${query}` : ''}`);
    },
    getById: (id: string) => api.get<Product>(`/products/${id}`),
  },
  categories: {
    getAll: () => api.get<Category[]>('/categories')
  },
  cart: {
    get: () => api.get<{ items: CartItem[] }>('/cart'),
    add: (item: { productId: string; quantity: number; weight?: string }) =>
      fetchWithAuth('/cart/add', {
        method: 'POST',
        body: JSON.stringify({ ...item, weight: item.weight || '1kg' }),
      }),
    remove: (productId: string, weight: string = '1kg') =>
      fetchWithAuth(`/cart/remove/${productId}/${encodeURIComponent(weight)}`, { method: 'DELETE' }),
    update: (productId: string, quantity: number, weight: string = '1kg') =>
      fetchWithAuth('/cart/update', {
        method: 'PUT',
        body: JSON.stringify({ productId, quantity, weight }),
      }),
    clear: () => fetchWithAuth('/cart/clear', { method: 'DELETE' }),
  },
  orders: {
    create: (data: CreateOrderPayload) => fetchWithAuth('/orders', { method: 'POST', body: JSON.stringify(data) }),
    getHistory: () => api.get<Order[]>('/orders/history'),
    getAllAdmin: () => api.get<Order[]>('/orders/all'),
    // Backward-compatible alias for existing callers.
    getAll: () => api.get<Order[]>('/orders/history'),
    getById: (id: string) => api.get<Order>(`/orders/${id}`)
  },
  auth: {
    register: (data: RegisterPayload) => fetchWithAuth('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    getProfile: () => api.get<Partial<User>>('/auth/profile'),
    updateProfile: (data: Partial<User>) => fetchWithAuth('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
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
    getAll: () => api.get<Notification[]>('/notifications'),
    markRead: (id: string) => fetchWithAuth(`/notifications/${id}/read`, { method: 'PUT' }),
    markAllRead: () => fetchWithAuth('/notifications/read-all', { method: 'PUT' })
  },
  combos: {
    getAll: () => api.get<Combo[]>('/combos'),
    getById: (id: string) => fetchWithAuth(`/combos/${id}`),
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
    create: (data: CreateReviewPayload) => fetchWithAuth('/reviews', { method: 'POST', body: JSON.stringify(data) })
  },
  search: {
    products: (query: string, filters?: ProductSearchFilters) => {
      const filterEntries = filters
        ? Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined)) as Record<string, string>
        : {};
      const q = new URLSearchParams({ q: query, ...filterEntries }).toString();
      return fetchWithAuth(`/search/products?${q}`);
    }
  }
};

export default api;
