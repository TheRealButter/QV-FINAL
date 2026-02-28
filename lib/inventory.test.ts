import { describe, expect, it } from 'vitest';
import { CartItem, MenuItem } from '../types';
import { applyCheckoutStockAdjustments, applyFiniteStockAvailability, toggleInfiniteStockState } from './inventory';

const makeItem = (overrides: Partial<MenuItem> = {}): MenuItem => ({
  id: 'item-1',
  name: 'Test Item',
  basePrice: 10,
  category: 'Mains',
  stockCount: 5,
  isAvailable: true,
  ...overrides
});

describe('inventory state transitions', () => {
  it('switches finite stock to infinite stock and forces availability true', () => {
    const next = toggleInfiniteStockState(makeItem({ stockCount: 3, isAvailable: false }));

    expect(next.stockCount).toBe(-1);
    expect(next.isAvailable).toBe(true);
  });

  it('switches infinite stock to finite stock and makes item unavailable at zero', () => {
    const next = toggleInfiniteStockState(makeItem({ stockCount: -1, isAvailable: true }));

    expect(next.stockCount).toBe(0);
    expect(next.isAvailable).toBe(false);
  });

  it('decrements finite stock after checkout and keeps infinite stock unchanged', () => {
    const menu: MenuItem[] = [
      makeItem({ id: 'finite', stockCount: 4, isAvailable: true }),
      makeItem({ id: 'infinite', stockCount: -1, isAvailable: true })
    ];

    const soldItems: CartItem[] = [
      {
        ...makeItem({ id: 'finite' }),
        cartId: 'c1',
        qty: 3,
        finalUnitPrice: 10,
        selectedAddons: []
      },
      {
        ...makeItem({ id: 'infinite', stockCount: -1 }),
        cartId: 'c2',
        qty: 2,
        finalUnitPrice: 10,
        selectedAddons: []
      }
    ];

    const nextMenu = applyCheckoutStockAdjustments(menu, soldItems);

    expect(nextMenu[0].stockCount).toBe(1);
    expect(nextMenu[0].isAvailable).toBe(true);
    expect(nextMenu[1].stockCount).toBe(-1);
    expect(nextMenu[1].isAvailable).toBe(true);
  });

  it('enforces finite-stock invariant: zero stock means unavailable', () => {
    const next = applyFiniteStockAvailability(makeItem({ stockCount: 2, isAvailable: true }), 0);

    expect(next.stockCount).toBe(0);
    expect(next.isAvailable).toBe(false);
  });
});
