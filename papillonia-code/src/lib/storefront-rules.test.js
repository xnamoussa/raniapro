import { describe, expect, test } from 'bun:test';
import { adminAccess, orderTotals, recoveryAccess } from './storefront-rules';

describe('Papillonia commerce rules', () => {
  test('delivery is exactly 7 Tunisian dinars on every nonempty order', () => {
    expect(orderTotals(28, true)).toEqual({ subtotal: 28, shipping: 7, total: 35 });
    expect(orderTotals(300, true)).toEqual({ subtotal: 300, shipping: 7, total: 307 });
    expect(orderTotals(0, false).shipping).toBe(0);
  });
  test('only a signed-in user with a verified admin role gets admin access', () => {
    expect(adminAccess(undefined, true)).toBe(false);
    expect(adminAccess('ordinary-user', false)).toBe(false);
    expect(adminAccess('pending-user', null)).toBe(false);
    expect(adminAccess('administrator', true)).toBe(true);
  });
  test('password recovery requires both a verified user and a recovery callback', () => {
    expect(recoveryAccess(undefined, true)).toBe(false);
    expect(recoveryAccess('signed-in-user', false)).toBe(false);
    expect(recoveryAccess('recovery-user', true)).toBe(true);
  });
});