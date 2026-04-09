import { generatePayhereHash, initializePayherePayment } from '../../config/payhere.config';

describe('payhere config', () => {
    describe('generatePayhereHash', () => {
        it('should generate an uppercase MD5 hash', () => {
            const hash = generatePayhereHash('MERCHANT1', 'ORDER001', 1500, 'LKR', 'secret123');
            expect(hash).toBeDefined();
            expect(typeof hash).toBe('string');
            expect(hash).toMatch(/^[A-F0-9]+$/);
        });

        it('should produce consistent hashes for same input', () => {
            const hash1 = generatePayhereHash('M1', 'O1', 100, 'LKR', 'secret');
            const hash2 = generatePayhereHash('M1', 'O1', 100, 'LKR', 'secret');
            expect(hash1).toBe(hash2);
        });

        it('should produce different hashes for different input', () => {
            const hash1 = generatePayhereHash('M1', 'O1', 100, 'LKR', 'secret');
            const hash2 = generatePayhereHash('M1', 'O2', 100, 'LKR', 'secret');
            expect(hash1).not.toBe(hash2);
        });

        it('should format amount to 2 decimal places', () => {
            const hash1 = generatePayhereHash('M1', 'O1', 100, 'LKR', 'secret');
            const hash2 = generatePayhereHash('M1', 'O1', 100.00, 'LKR', 'secret');
            expect(hash1).toBe(hash2);
        });
    });

    describe('initializePayherePayment', () => {
        it('should return payment payload with correct fields', () => {
            const result = initializePayherePayment({
                orderId: 'ORD001',
                amount: 2500,
                customerName: 'John Silva',
                customerEmail: 'john@test.com',
                customerPhone: '+94771234567',
                items: 'Carrot, Tomato',
            });

            expect(result).toHaveProperty('merchant_id');
            expect(result).toHaveProperty('order_id', 'ORD001');
            expect(result).toHaveProperty('amount', '2500.00');
            expect(result).toHaveProperty('currency', 'LKR');
            expect(result).toHaveProperty('hash');
            expect(result).toHaveProperty('first_name', 'John');
            expect(result).toHaveProperty('last_name', 'Silva');
            expect(result).toHaveProperty('email', 'john@test.com');
            expect(result).toHaveProperty('phone', '+94771234567');
            expect(result).toHaveProperty('items', 'Carrot, Tomato');
            expect(result).toHaveProperty('return_url');
            expect(result).toHaveProperty('cancel_url');
            expect(result).toHaveProperty('notify_url');
        });

        it('should handle single-word names', () => {
            const result = initializePayherePayment({
                orderId: 'ORD002',
                amount: 1000,
                customerName: 'Kamal',
                customerEmail: 'kamal@test.com',
                customerPhone: '0771234567',
                items: 'Beans',
            });

            expect(result.first_name).toBe('Kamal');
            expect(result.last_name).toBe('');
        });
    });
});
