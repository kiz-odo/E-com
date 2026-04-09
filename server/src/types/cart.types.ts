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
    updatedAt: string;
}

export interface AddToCartDTO {
    productId: string;
    quantity: number;
    weight: string;
}

export interface UpdateCartItemDTO {
    productId: string;
    quantity: number;
    weight: string;
}
