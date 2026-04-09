// ─── Common ───────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
    success: boolean;
    message: string;
    data?: T;
    error?: string;
    pagination?: PaginationInfo;
}

export interface PaginationInfo {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

// ─── User ─────────────────────────────────────────────────────────────

export interface UserAddress {
    id: string;
    label: string;
    receiverName?: string;
    receiverPhone?: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    district?: string;
    province?: string;
    postalCode: string;
    lat?: number;
    lng?: number;
    isDefault?: boolean;
}

export interface User {
    uid: string;
    email: string;
    name: string;
    phone: string;
    role: 'customer' | 'admin' | 'driver';
    addresses: UserAddress[];
    loyaltyPoints: number;
    preferredLanguage: 'en' | 'si' | 'ta';
    isActive: boolean;
    avatar?: string;
    isEmailVerified?: boolean;
    isPhoneVerified?: boolean;
    lastLoginAt?: string;
    fcmTokens?: string[];
}

// ─── Product ──────────────────────────────────────────────────────────

export interface WeightOption {
    weight: string;
    price: number;
    unit: 'g' | 'kg';
}

export interface Product {
    id: string;
    name_en: string;
    name_si: string;
    description_en: string;
    description_si: string;
    categoryId: string;
    type: 'organic' | 'normal';
    basePrice: number;
    weightOptions: WeightOption[];
    stock: number;
    badges: string[];
    images: string[];
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

// ─── Category ─────────────────────────────────────────────────────────

export interface Category {
    id: string;
    name_en: string;
    name_si: string;
    description_en: string;
    description_si: string;
    icon: string;
    image: string;
    sortOrder: number;
    isActive: boolean;
}

// ─── Cart ─────────────────────────────────────────────────────────────

export interface CartItem {
    productId: string;
    productName_en: string;
    productName_si: string;
    quantity: number;
    weight: string;
    unitPrice: number;
    totalPrice: number;
    image?: string;
}

export interface Cart {
    userId: string;
    items: CartItem[];
    totalAmount: number;
}

// ─── Order ────────────────────────────────────────────────────────────

export interface DeliverySlot {
    date: string;
    slot: 'morning' | 'afternoon' | 'evening';
}

export interface DeliveryAddress {
    addressLine1: string;
    addressLine2?: string;
    city: string;
    postalCode: string;
    lat?: number;
    lng?: number;
    contactPhone: string;
    specialInstructions?: string;
}

export interface OrderItem {
    productId: string;
    productName_en: string;
    productName_si: string;
    quantity: number;
    weight: string;
    unitPrice: number;
    totalPrice: number;
    image?: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'out_for_delivery' | 'delivered' | 'cancelled';

export interface Order {
    id: string;
    userId: string;
    userName: string;
    userPhone: string;
    items: OrderItem[];
    subtotal: number;
    deliveryFee: number;
    discount: number;
    loyaltyPointsUsed: number;
    loyaltyPointsDiscount: number;
    loyaltyPointsEarned: number;
    totalAmount: number;
    status: OrderStatus;
    deliverySlot: DeliverySlot;
    deliveryAddress: DeliveryAddress;
    paymentMethod: 'cod' | 'bank_transfer' | 'online';
    paymentStatus: 'pending' | 'completed' | 'failed' | 'refunded';
    driverId?: string;
    notes?: string;
    createdAt: string;
    updatedAt: string;
}

// ─── Combo ────────────────────────────────────────────────────────────

export interface ComboItem {
    productId: string;
    weight: string;
    quantity: number;
}

export interface Combo {
    id: string;
    name_en: string;
    name_si: string;
    description_en: string;
    description_si: string;
    items: ComboItem[];
    itemsWithDetails?: ComboItemWithProduct[];
    originalPrice: number;
    comboPrice: number;
    discount: number;
    image: string;
    isActive: boolean;
}

export interface ComboItemWithProduct extends ComboItem {
    product: Product | null;
}

// ─── Recipe ───────────────────────────────────────────────────────────

export interface Recipe {
    id: string;
    title_en: string;
    title_si: string;
    ingredients: string[];
    steps_en: string[];
    steps_si: string[];
    image: string;
    relatedProducts: string[];
    cookingTime: string;
    servings: number;
}

// ─── Review ───────────────────────────────────────────────────────────

export interface Review {
    id: string;
    productId: string;
    userId: string;
    userName: string;
    rating: number;
    comment: string;
    status: 'pending' | 'approved' | 'rejected';
    createdAt: string;
}

// ─── Notification ─────────────────────────────────────────────────────

export interface Notification {
    id: string;
    userId: string;
    title: string;
    message: string;
    type: string;
    isRead: boolean;
    createdAt: string;
}

// ─── Wishlist ─────────────────────────────────────────────────────────

export interface Wishlist {
    productIds: string[];
    products: Product[];
}

// ─── Loyalty ──────────────────────────────────────────────────────────

export interface LoyaltyData {
    currentPoints: number;
    transactions: LoyaltyTransaction[];
}

export interface LoyaltyTransaction {
    id: string;
    userId: string;
    type: 'earned' | 'redeemed' | 'refunded' | 'cancelled';
    points: number;
    description?: string;
    orderId?: string;
    createdAt: string;
}
