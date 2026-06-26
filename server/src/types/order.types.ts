import { TimestampFields } from './common.types';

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

export interface DeliverySlot {
    date: string;        // ISO date string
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

export interface Order extends TimestampFields {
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
    status: 'pending' | 'confirmed' | 'processing' | 'out_for_delivery' | 'delivered' | 'cancelled';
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
    updatedAt: string;   // ISO timestamp of last ping
}

export interface CreateOrderDTO {
    items: {
        productId: string;
        quantity: number;
        weight: string;
    }[];
    deliverySlot: DeliverySlot;
    deliveryAddress: DeliveryAddress;
    paymentMethod: 'cod' | 'bank_transfer' | 'online';
    loyaltyPointsToUse?: number;
    notes?: string;
}

export interface UpdateOrderStatusDTO {
    status: Order['status'];
    driverId?: string;
}
