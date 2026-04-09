import {
    COLLECTIONS, ORDER_STATUS_FLOW,
    PAYMENT_METHOD, USER_ROLES, DELIVERY_SLOTS, LANGUAGES,
} from '../../config/constants';

describe('constants', () => {
    describe('COLLECTIONS', () => {
        it('should have all required collection names', () => {
            expect(COLLECTIONS.USERS).toBe('users');
            expect(COLLECTIONS.PRODUCTS).toBe('products');
            expect(COLLECTIONS.CATEGORIES).toBe('categories');
            expect(COLLECTIONS.ORDERS).toBe('orders');
            expect(COLLECTIONS.PAYMENTS).toBe('payments');
            expect(COLLECTIONS.CARTS).toBe('carts');
            expect(COLLECTIONS.SUBSCRIPTIONS).toBe('subscriptions');
            expect(COLLECTIONS.REVIEWS).toBe('reviews');
        });
    });

    describe('ORDER_STATUS_FLOW', () => {
        it('should allow pending -> confirmed transition', () => {
            expect(ORDER_STATUS_FLOW.pending).toContain('confirmed');
        });

        it('should allow cancellation from pending, confirmed, processing', () => {
            expect(ORDER_STATUS_FLOW.pending).toContain('cancelled');
            expect(ORDER_STATUS_FLOW.confirmed).toContain('cancelled');
            expect(ORDER_STATUS_FLOW.processing).toContain('cancelled');
        });

        it('should not allow cancellation from delivered', () => {
            expect(ORDER_STATUS_FLOW.delivered).not.toContain('cancelled');
            expect(ORDER_STATUS_FLOW.delivered).toHaveLength(0);
        });

        it('should not allow transitions from cancelled', () => {
            expect(ORDER_STATUS_FLOW.cancelled).toHaveLength(0);
        });

        it('should follow correct order flow', () => {
            expect(ORDER_STATUS_FLOW.pending).toContain('confirmed');
            expect(ORDER_STATUS_FLOW.confirmed).toContain('processing');
            expect(ORDER_STATUS_FLOW.processing).toContain('out_for_delivery');
            expect(ORDER_STATUS_FLOW.out_for_delivery).toContain('delivered');
        });
    });

    describe('PAYMENT_METHOD', () => {
        it('should have all payment methods', () => {
            expect(PAYMENT_METHOD.COD).toBe('cod');
            expect(PAYMENT_METHOD.BANK_TRANSFER).toBe('bank_transfer');
            expect(PAYMENT_METHOD.ONLINE).toBe('online');
        });
    });

    describe('USER_ROLES', () => {
        it('should have all roles', () => {
            expect(USER_ROLES.CUSTOMER).toBe('customer');
            expect(USER_ROLES.ADMIN).toBe('admin');
            expect(USER_ROLES.DRIVER).toBe('driver');
        });
    });

    describe('DELIVERY_SLOTS', () => {
        it('should have all time slots', () => {
            expect(DELIVERY_SLOTS.MORNING).toBe('morning');
            expect(DELIVERY_SLOTS.AFTERNOON).toBe('afternoon');
            expect(DELIVERY_SLOTS.EVENING).toBe('evening');
        });
    });

    describe('LANGUAGES', () => {
        it('should support English and Sinhala', () => {
            expect(LANGUAGES.EN).toBe('en');
            expect(LANGUAGES.SI).toBe('si');
        });
    });
});
