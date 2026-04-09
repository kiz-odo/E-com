// Application-wide constants

export const COLLECTIONS = {
    USERS: 'users',
    PRODUCTS: 'products',
    CATEGORIES: 'categories',
    CARTS: 'carts',
    ORDERS: 'orders',
    PAYMENTS: 'payments',
    SUBSCRIPTIONS: 'subscriptions',
    COMBOS: 'combos',
    RECIPES: 'recipes',
    REVIEWS: 'reviews',
    WISHLISTS: 'wishlists',
    NOTIFICATIONS: 'notifications',
    DELIVERY_AREAS: 'deliveryAreas',
    LOYALTY_TRANSACTIONS: 'loyaltyTransactions',
    REFERRALS: 'referrals',
    COUPONS: 'coupons',
    API_KEYS: 'apiKeys',
    SETTINGS: 'settings',
} as const;

export const ORDER_STATUS = {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    PROCESSING: 'processing',
    OUT_FOR_DELIVERY: 'out_for_delivery',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled',
} as const;

/**
 * Valid order status transitions.
 * Key = current status, Value = array of allowed next statuses.
 */
export const ORDER_STATUS_FLOW: Record<string, string[]> = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['processing', 'cancelled'],
    processing: ['out_for_delivery', 'cancelled'],
    out_for_delivery: ['delivered'],
    delivered: [],
    cancelled: [],
};

export const PAYMENT_STATUS = {
    PENDING: 'pending',
    COMPLETED: 'completed',
    FAILED: 'failed',
    REFUNDED: 'refunded',
} as const;

export const PAYMENT_METHOD = {
    COD: 'cod',
    BANK_TRANSFER: 'bank_transfer',
    ONLINE: 'online',
} as const;

export const USER_ROLES = {
    CUSTOMER: 'customer',
    ADMIN: 'admin',
    DRIVER: 'driver',
} as const;

export const PRODUCT_TYPE = {
    ORGANIC: 'organic',
    NORMAL: 'normal',
} as const;

export const BADGES = {
    TODAY_FRESH: 'today_fresh',
    NEW_ARRIVAL: 'new_arrival',
    PRICE_DROP: 'price_drop',
    BEST_SELLER: 'best_seller',
    LIMITED: 'limited',
} as const;

export const SUBSCRIPTION_TYPE = {
    WEEKLY: 'weekly',
    MONTHLY: 'monthly',
} as const;

export const REVIEW_STATUS = {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected',
} as const;

export const DELIVERY_SLOTS = {
    MORNING: 'morning',
    AFTERNOON: 'afternoon',
    EVENING: 'evening',
} as const;

export const LANGUAGES = {
    EN: 'en',
    SI: 'si',
} as const;

import { env } from './env';

export const MIN_ORDER_AMOUNT = env.MIN_ORDER_AMOUNT;
export const LOYALTY_POINTS_PER_100 = env.LOYALTY_POINTS_PER_100;
export const FREE_DELIVERY_THRESHOLD = env.FREE_DELIVERY_THRESHOLD;
export const DELIVERY_FEE = env.DELIVERY_FEE;
export const LOW_STOCK_THRESHOLD = env.LOW_STOCK_THRESHOLD;
