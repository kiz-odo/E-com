// ─── Common ───────────────────────────────────────────────────────────

export interface TimestampFields {
    createdAt?: string;
    updatedAt?: string;
}

// ─── User ─────────────────────────────────────────────────────────────

export enum UserRole {
    CUSTOMER = 'customer',
    ADMIN = 'admin',
    DRIVER = 'driver'
}

export enum LanguageEnum {
    EN = 'en',
    SI = 'si',
    TA = 'ta'
}

export interface Address {
    id: string;
    label: 'Home' | 'Office' | 'Other' | string;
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
    isDefault: boolean;
}

export interface User extends TimestampFields {
    uid: string;
    email: string;
    name: string;
    phone: string;
    role: UserRole | string;
    addresses: Address[];
    loyaltyPoints: number;
    preferredLanguage: LanguageEnum | string;
    isActive: boolean;
    avatar?: string;
    isEmailVerified?: boolean;
    isPhoneVerified?: boolean;
    lastLoginAt?: string | Date;
    fcmTokens?: string[];
}

// ─── Product ──────────────────────────────────────────────────────────

export interface WeightOption {
    weight: string;
    price: number;
    unit: 'g' | 'kg';
}

export type ProductBadge = 'new' | 'sale' | 'bestseller' | 'organic' | string;

export interface Product extends TimestampFields {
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
    badges: ProductBadge[];
    images: string[];
    isActive: boolean;
    searchTerms?: string[];
}

// ─── Category ─────────────────────────────────────────────────────────

export interface Category extends TimestampFields {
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
    id?: string;
    productId: string;
    productName_en: string;
    productName_si: string;
    quantity: number;
    weight: string;
    unitPrice: number;
    totalPrice: number;
    image?: string;
}

// ─── Order ────────────────────────────────────────────────────────────

export interface DeliverySlot {
    date: string;
    slot: 'morning' | 'afternoon' | 'evening';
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

export interface Order extends TimestampFields {
    id: string;
    createdAt: string;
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
    driverLocation?: DriverLocation;
    notes?: string;
}

export interface DriverLocation {
    lat: number;
    lng: number;
    updatedAt: string;
}

export interface OrderTracking {
    orderId: string;
    status: OrderStatus;
    paymentStatus: Order['paymentStatus'];
    deliverySlot: DeliverySlot | null;
    driverLocation: DriverLocation | null;
    destination: { lat: number; lng: number } | null;
    isLive: boolean;
}

// ─── Notification ─────────────────────────────────────────────────────

export interface Notification {
    id: string;
    userId: string;
    title: string;
    message: string;
    type: 'order_update' | 'promotion' | 'delivery' | 'system' | string;
    isRead: boolean;
    createdAt: string;
}

// ─── Coupon & Subscription (Inferred) ──────────────────────────────────

export interface Coupon {
    id: string;
    code: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    minOrderAmount?: number;
    maxDiscountAmount?: number;
    validFrom: string;
    validUntil: string;
    isActive: boolean;
    usageLimit?: number;
    timesUsed?: number;
}

export interface SubscriptionPlan {
    id: string;
    name_en: string;
    name_si: string;
    price: number;
    frequency: 'weekly' | 'biweekly' | 'monthly';
    description_en: string;
    description_si: string;
    features: string[];
    isActive: boolean;
}

export interface ComboItem {
    productId: string;
    weight: string;
    quantity?: number;
}

export interface ComboItemWithDetails {
    product?: Product;
    productId?: string;
    weight: string;
    quantity?: number;
}

export interface Combo extends TimestampFields {
    id: string;
    name_en: string;
    name_si: string;
    description_en: string;
    description_si: string;
    originalPrice: number;
    comboPrice: number;
    discount?: number;
    image?: string;
    items?: ComboItem[];
    itemsWithDetails?: ComboItemWithDetails[];
    isActive: boolean;
}

export interface Review extends TimestampFields {
    id: string;
    createdAt: string;
    userId: string;
    userName: string;
    productId: string;
    rating: number;
    comment: string;
    status: 'pending' | 'approved' | 'rejected';
}

export interface Recipe extends TimestampFields {
    id: string;
    title_en: string;
    title_si: string;
    description_en?: string;
    description_si?: string;
    ingredients: string[];
    steps_en: string[];
    steps_si: string[];
    cookingTime: string;
    servings: number;
    image?: string;
    relatedProducts: string[];
    isActive?: boolean;
}
