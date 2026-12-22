import { test, expect } from 'bun:test';
import { validGuestLinkHours } from './guest-link-policy';
test('guest links must expire between one hour and one year', () => {
  for (const hours of [1, 168, 8760]) expect(validGuestLinkHours(hours)).toBe(true);
  for (const hours of [0, -1, 8761, 1.5, NaN, Infinity]) expect(validGuestLinkHours(hours)).toBe(false);
});
