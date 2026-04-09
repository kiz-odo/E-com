import { expect, test, describe } from 'vitest';
import { formatPrice, getOrderStatusColor, getOrderStatusLabel } from '../utils';

describe('Utils', () => {
  test('formatPrice formats numbers correctly', () => {
    expect(formatPrice(1500)).toBe('Rs. 1,500.00');
    expect(formatPrice(0)).toBe('Rs. 0.00');
  });

  test('getOrderStatusColor returns correct tailwind classes', () => {
    expect(getOrderStatusColor('pending')).toContain('yellow');
    expect(getOrderStatusColor('delivered')).toContain('green');
    expect(getOrderStatusColor('cancelled')).toContain('red');
  });

  test('getOrderStatusLabel returns correct translations', () => {
    expect(getOrderStatusLabel('pending', 'en')).toBe('Pending');
    expect(getOrderStatusLabel('delivered', 'en')).toBe('Delivered');
  });
});
