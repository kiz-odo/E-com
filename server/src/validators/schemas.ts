/**
 * Zod Validation Schemas for all API endpoints.
 * Provides strong runtime type checking and validation for request data.
 * 
 * Usage with validate middleware:
 *   router.post('/register', validateSchema(registerSchema), controller.register);
 */
import { z } from 'zod';

// ─── Common Validators ───────────────────────────────────────────────
const sriLankanPhone = z.string().regex(
    /^(?:\+94|0)?[0-9]{9,10}$/,
    'Invalid Sri Lankan phone number (e.g., +94771234567 or 0771234567)'
);

const email = z.string().email('Invalid email address').max(255);
const objectId = z.string().min(1, 'ID is required').max(128);
const positiveNumber = z.number().positive('Must be a positive number');
const nonEmptyString = z.string().min(1, 'Cannot be empty').max(1000);

// ─── Auth Schemas ────────────────────────────────────────────────────
export const registerSchema = z.object({
    email: email,
    name: z.string().min(2, 'Name must be at least 2 characters').max(100),
    phone: sriLankanPhone,
    preferredLanguage: z.enum(['en', 'si']).optional(),
});

export const loginSchema = z.object({
    email: email,
    password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
    name: z.string().min(2).max(100).optional(),
    phone: sriLankanPhone.optional(),
    language: z.enum(['en', 'si']).optional(),
});

export const addressSchema = z.object({
    label: z.string().max(50).optional(),
    addressLine1: z.string().min(1, 'Address is required').max(200),
    addressLine2: z.string().max(200).optional(),
    city: z.string().min(1, 'City is required').max(100),
    postalCode: z.string().max(10).optional(),
    contactPhone: sriLankanPhone,
    isDefault: z.boolean().optional(),
});

export const passwordResetSchema = z.object({
    email: email,
});

// ─── Product Schemas ─────────────────────────────────────────────────
export const createProductSchema = z.object({
    name_en: nonEmptyString,
    name_si: nonEmptyString,
    description_en: z.string().max(2000).optional(),
    description_si: z.string().max(2000).optional(),
    categoryId: objectId,
    price: positiveNumber,
    unit: z.enum(['kg', 'g', '500g', 'piece', 'bunch', 'pack']),
    stock: z.number().int().min(0, 'Stock cannot be negative'),
    images: z.array(z.string().url()).max(10).optional(),
    type: z.enum(['organic', 'normal']).optional(),
    badges: z.array(z.enum(['today_fresh', 'new_arrival', 'price_drop', 'best_seller', 'limited'])).optional(),
    minOrderQty: z.number().int().min(1).optional(),
    maxOrderQty: z.number().int().min(1).optional(),
    nutritionInfo: z.object({
        calories: z.number().optional(),
        protein: z.string().optional(),
        fiber: z.string().optional(),
        vitamins: z.array(z.string()).optional(),
    }).optional(),
});

export const updateProductSchema = createProductSchema.partial();

// ─── Category Schemas ────────────────────────────────────────────────
export const createCategorySchema = z.object({
    name_en: nonEmptyString,
    name_si: nonEmptyString,
    description_en: z.string().max(500).optional(),
    description_si: z.string().max(500).optional(),
    image: z.string().url().optional(),
    displayOrder: z.number().int().min(0).optional(),
});

// ─── Cart Schemas ────────────────────────────────────────────────────
export const addToCartSchema = z.object({
    productId: objectId,
    quantity: z.number().int().min(1, 'Quantity must be at least 1').max(100),
    weight: z.number().positive().optional(),
});

export const updateCartItemSchema = z.object({
    quantity: z.number().int().min(0, 'Quantity cannot be negative').max(100),
});

// ─── Order Schemas ───────────────────────────────────────────────────
export const createOrderSchema = z.object({
    items: z.array(z.object({
        productId: objectId,
        productName_en: z.string().optional(),
        productName_si: z.string().optional(),
        quantity: z.number().int().min(1),
        weight: z.number().positive().optional(),
        unitPrice: positiveNumber,
        totalPrice: positiveNumber,
        image: z.string().optional(),
    })).min(1, 'Order must contain at least one item'),
    deliverySlot: z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD format'),
        slot: z.enum(['morning', 'afternoon', 'evening']),
    }),
    deliveryAddress: addressSchema,
    paymentMethod: z.enum(['cod', 'bank_transfer', 'online']),
    loyaltyPointsToUse: z.number().int().min(0).optional(),
    notes: z.string().max(500).optional(),
});

export const updateOrderStatusSchema = z.object({
    status: z.enum(['pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered', 'cancelled']),
    note: z.string().max(500).optional(),
});

// ─── Payment Schemas ─────────────────────────────────────────────────
export const paymentCODSchema = z.object({
    orderId: objectId,
});

export const paymentBankTransferSchema = z.object({
    orderId: objectId,
    receiptUrl: z.string().url('Invalid receipt URL').optional(),
    bankReference: z.string().max(100).optional(),
});

export const paymentOnlineSchema = z.object({
    orderId: objectId,
    transactionId: z.string().min(1, 'Transaction ID is required'),
});

export const verifyPaymentSchema = z.object({
    status: z.enum(['completed', 'failed', 'refunded']),
});

// ─── Review Schemas ──────────────────────────────────────────────────
export const createReviewSchema = z.object({
    productId: objectId,
    orderId: objectId.optional(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().max(1000).optional(),
});

// ─── Subscription Schemas ────────────────────────────────────────────
export const createSubscriptionSchema = z.object({
    type: z.enum(['weekly', 'monthly']),
    items: z.array(z.object({
        productId: objectId,
        quantity: z.number().int().min(1),
    })).min(1, 'Subscription must contain at least one item'),
    deliveryAddress: addressSchema,
    deliverySlot: z.object({
        slot: z.enum(['morning', 'afternoon', 'evening']),
    }),
    paymentMethod: z.enum(['cod', 'bank_transfer', 'online']),
});

// ─── Combo Schemas ───────────────────────────────────────────────────
export const createComboSchema = z.object({
    name_en: nonEmptyString,
    name_si: nonEmptyString,
    description_en: z.string().max(1000).optional(),
    description_si: z.string().max(1000).optional(),
    items: z.array(z.object({
        productId: objectId,
        quantity: z.number().int().min(1),
    })).min(2, 'Combo must contain at least 2 items'),
    originalPrice: positiveNumber,
    comboPrice: positiveNumber,
    image: z.string().url().optional(),
});

// ─── Coupon Schema (new feature) ─────────────────────────────────────
export const createCouponSchema = z.object({
    code: z.string().min(3).max(30).regex(/^[A-Z0-9_-]+$/, 'Code can only contain uppercase letters, numbers, hyphens, and underscores'),
    type: z.enum(['percentage', 'fixed']),
    value: positiveNumber,
    minOrderAmount: z.number().min(0).optional(),
    maxDiscountAmount: z.number().positive().optional(),
    usageLimit: z.number().int().min(1).optional(),
    expiresAt: z.string().datetime().optional(),
    applicableCategories: z.array(objectId).optional(),
});

export const applyCouponSchema = z.object({
    code: z.string().min(1, 'Coupon code is required'),
});

// ─── Notification Schema ─────────────────────────────────────────────
export const sendNotificationSchema = z.object({
    userId: objectId.optional(),
    title_en: nonEmptyString,
    title_si: nonEmptyString.optional(),
    message_en: z.string().max(500),
    message_si: z.string().max(500).optional(),
    type: z.enum(['order', 'promotion', 'system', 'delivery']).optional(),
});

// ─── Delivery Area Schemas ───────────────────────────────────────────
export const createDeliveryAreaSchema = z.object({
    name: nonEmptyString,
    cities: z.array(z.string().min(1)).min(1, 'At least one city is required'),
    deliveryFee: z.number().min(0),
    isActive: z.boolean().optional(),
});

// ─── Type exports for use in controllers ──────────────────────────────
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CreateCouponInput = z.infer<typeof createCouponSchema>;
