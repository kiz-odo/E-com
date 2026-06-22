/**
 * Zod Validation Schemas for API endpoints.
 * These schemas are aligned with the current controller payload contracts.
 */
import { z } from 'zod';

// Common validators
const sriLankanPhone = z.string().regex(
    /^(?:\+94|0)?[0-9]{9,10}$/,
    'Invalid Sri Lankan phone number (e.g., +94771234567 or 0771234567)'
);

const email = z.string().email('Invalid email address').max(255);
const objectId = z.string().min(1, 'ID is required').max(128);
const positiveNumber = z.number().positive('Must be a positive number');
const nonNegativeNumber = z.number().min(0, 'Must be a non-negative number');
const nonEmptyString = z.string().trim().min(1, 'Cannot be empty').max(1000);
const weightString = z.string().trim().min(1).max(32);

const passwordSchema = z.string()
    .min(8, 'Password must be at least 8 characters long')
    .max(128, 'Password must not exceed 128 characters')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one digit')
    .regex(/[^a-zA-Z0-9]/, 'Password must contain at least one special character');

// Auth schemas
export const registerSchema = z.object({
    email,
    password: passwordSchema,
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    phone: sriLankanPhone,
    preferredLanguage: z.enum(['en', 'si']).optional(),
});

export const loginSchema = z.object({
    email,
});

export const updateProfileSchema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: sriLankanPhone.optional(),
    preferredLanguage: z.enum(['en', 'si']).optional(),
    avatar: z.string().url().optional(),
});

export const addressSchema = z.object({
    label: z.string().trim().min(1).max(50),
    addressLine1: z.string().trim().min(1, 'Address is required').max(200),
    addressLine2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(1, 'City is required').max(100),
    postalCode: z.string().trim().min(1).max(12),
    lat: z.number().optional(),
    lng: z.number().optional(),
    contactPhone: sriLankanPhone.optional(),
});

export const passwordResetSchema = z.object({
    email,
});

// Product schemas
const weightOptionSchema = z.object({
    weight: weightString,
    price: nonNegativeNumber,
    unit: z.enum(['g', 'kg']).optional(),
});

export const createProductSchema = z.object({
    name_en: nonEmptyString,
    name_si: nonEmptyString,
    description_en: z.string().trim().max(2000).optional(),
    description_si: z.string().trim().max(2000).optional(),
    categoryId: objectId,
    type: z.enum(['organic', 'normal']).optional(),
    basePrice: nonNegativeNumber,
    weightOptions: z.array(weightOptionSchema).max(20).optional(),
    stock: z.number().int().min(0, 'Stock cannot be negative'),
    images: z.array(z.string().url()).max(10).optional(),
    badges: z.array(z.enum(['today_fresh', 'new_arrival', 'price_drop', 'best_seller', 'limited'])).optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const updateStockSchema = z.object({
    stock: z.number().int().min(0).optional(),
    basePrice: nonNegativeNumber.optional(),
}).refine((data) => data.stock !== undefined || data.basePrice !== undefined, {
    message: 'Provide stock or basePrice to update',
});

// Category schemas
export const createCategorySchema = z.object({
    name_en: nonEmptyString,
    name_si: nonEmptyString,
    description_en: z.string().trim().max(500).optional(),
    description_si: z.string().trim().max(500).optional(),
    image: z.string().url().optional(),
    sortOrder: z.number().int().min(0).optional(),
});

// Cart schemas
export const addToCartSchema = z.object({
    productId: objectId,
    quantity: z.number().int().min(1, 'Quantity must be at least 1').max(100),
    weight: weightString.optional(),
});

export const updateCartItemSchema = z.object({
    productId: objectId,
    quantity: z.number().int().min(0, 'Quantity cannot be negative').max(100),
    weight: weightString.optional(),
});

// Order schemas
const deliveryAddressSchema = z.object({
    addressLine1: z.string().trim().min(1, 'Address is required').max(200),
    addressLine2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(1, 'City is required').max(100),
    postalCode: z.string().trim().max(12).optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
    contactPhone: sriLankanPhone,
});

export const createOrderSchema = z.object({
    items: z.array(z.object({
        productId: objectId,
        quantity: z.number().int().min(1),
        weight: weightString.optional(),
    })).min(1, 'Order must contain at least one item'),
    deliverySlot: z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD format'),
        slot: z.enum(['morning', 'afternoon', 'evening']),
    }),
    deliveryAddress: deliveryAddressSchema,
    paymentMethod: z.enum(['cod', 'bank_transfer', 'online']),
    loyaltyPointsToUse: z.number().int().min(0).optional(),
    couponCode: z.string().trim().max(30).optional(),
    notes: z.string().trim().max(500).optional(),
});

export const updateOrderStatusSchema = z.object({
    status: z.enum(['pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered', 'cancelled']),
    driverId: objectId.optional(),
    note: z.string().trim().max(500).optional(),
});

// Payment schemas
export const paymentCODSchema = z.object({
    orderId: objectId,
});

export const paymentBankTransferSchema = z.object({
    orderId: objectId,
    receiptUrl: z.string().url('Invalid receipt URL').optional(),
    bankReference: z.string().trim().max(100).optional(),
});

export const paymentOnlineSchema = z.object({
    orderId: objectId,
});

export const verifyPaymentSchema = z.object({
    status: z.enum(['completed', 'failed', 'refunded']),
});

// Review schemas
export const createReviewSchema = z.object({
    productId: objectId,
    orderId: objectId.optional(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(1000).optional(),
});

export const moderateReviewSchema = z.object({
    status: z.enum(['approved', 'rejected']),
});

// Subscription schemas
export const createSubscriptionSchema = z.object({
    type: z.enum(['weekly', 'monthly']),
    items: z.array(z.object({
        productId: objectId,
        quantity: z.number().int().min(1).optional(),
        weight: weightString.optional(),
    })).min(1, 'Subscription must contain at least one item'),
    deliveryAddress: addressSchema.partial().optional(),
    deliverySlot: z.enum(['morning', 'afternoon', 'evening']).optional(),
    paymentMethod: z.enum(['cod', 'bank_transfer', 'online']).optional(),
});

export const updateSubscriptionSchema = createSubscriptionSchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    { message: 'No valid fields to update' }
);

// Combo schemas
export const createComboSchema = z.object({
    name_en: nonEmptyString,
    name_si: nonEmptyString,
    description_en: z.string().trim().max(1000).optional(),
    description_si: z.string().trim().max(1000).optional(),
    items: z.array(z.object({
        productId: objectId,
        quantity: z.number().int().min(1).optional(),
        weight: weightString.optional(),
    })).optional(),
    originalPrice: nonNegativeNumber.optional(),
    comboPrice: nonNegativeNumber,
    image: z.string().url().optional(),
    discount: nonNegativeNumber.optional(),
});

// Recipe schemas
export const createRecipeSchema = z.object({
    title_en: nonEmptyString,
    title_si: nonEmptyString,
    ingredients: z.array(z.string().trim().min(1)).optional(),
    steps_en: z.array(z.string().trim().min(1)).optional(),
    steps_si: z.array(z.string().trim().min(1)).optional(),
    image: z.string().url().optional(),
    relatedProducts: z.array(objectId).optional(),
    cookingTime: z.string().trim().max(64).optional(),
    servings: z.number().int().min(1).optional(),
});

export const updateRecipeSchema = createRecipeSchema.partial();

// Coupon schemas
export const createCouponSchema = z.object({
    code: z.string().trim().min(3).max(30).regex(/^[A-Z0-9_-]+$/, 'Code can only contain uppercase letters, numbers, hyphens, and underscores'),
    description_en: z.string().trim().min(1).max(500),
    description_si: z.string().trim().min(1).max(500),
    type: z.enum(['percentage', 'fixed']),
    value: positiveNumber,
    minOrderAmount: nonNegativeNumber.optional(),
    maxDiscount: nonNegativeNumber.nullable().optional(),
    usageLimit: z.number().int().min(0).optional(),
    perUserLimit: z.number().int().min(0).optional(),
    validFrom: z.string().datetime(),
    validUntil: z.string().datetime(),
    applicableCategories: z.array(objectId).optional(),
});

export const validateCouponSchema = z.object({
    code: z.string().trim().min(1, 'Coupon code is required'),
    orderAmount: nonNegativeNumber,
    categoryIds: z.array(objectId).optional(),
});

// Backward-compatible alias
export const applyCouponSchema = validateCouponSchema;

// Notification schema
export const sendNotificationSchema = z.object({
    userId: objectId.optional(),
    title: nonEmptyString,
    message: z.string().trim().max(500),
    type: z.enum(['order', 'promotion', 'system', 'delivery']).optional(),
});

// Delivery schemas
export const createDeliveryAreaSchema = z.object({
    name: nonEmptyString,
    cities: z.array(z.string().trim().min(1)).min(1, 'At least one city is required'),
    deliveryFee: nonNegativeNumber,
    isActive: z.boolean().optional(),
});

export const validateDeliveryAreaSchema = z.object({
    postalCode: z.string().trim().min(1).max(12).optional(),
    city: z.string().trim().min(1).max(100).optional(),
}).refine((data) => Boolean(data.postalCode || data.city), {
    message: 'postalCode or city is required',
});

export const calculateDeliveryFeeSchema = z.object({
    subtotal: nonNegativeNumber,
    postalCode: z.string().trim().max(12).optional(),
});

export const updateDeliverySettingsSchema = z.object({
    deliveryFee: nonNegativeNumber,
    freeDeliveryThreshold: nonNegativeNumber,
});

// Type exports
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CreateCouponInput = z.infer<typeof createCouponSchema>;
