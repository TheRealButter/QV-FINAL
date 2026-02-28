import { CartItem, MenuItem } from '../types';

const INFINITE_STOCK = -1;

export const applyFiniteStockAvailability = (item: MenuItem, nextStockCount: number): MenuItem => {
  if (nextStockCount === INFINITE_STOCK) {
    return {
      ...item,
      stockCount: INFINITE_STOCK,
      isAvailable: true
    };
  }

  const sanitizedStockCount = Math.max(0, Math.floor(nextStockCount));
  return {
    ...item,
    stockCount: sanitizedStockCount,
    isAvailable: sanitizedStockCount > 0
  };
};

export const toggleInfiniteStockState = (item: MenuItem): MenuItem => {
  if (item.stockCount === INFINITE_STOCK) {
    return applyFiniteStockAvailability(item, 0);
  }

  return applyFiniteStockAvailability(item, INFINITE_STOCK);
};

export const applyCheckoutStockAdjustments = (menu: MenuItem[], soldItems: CartItem[]): MenuItem[] => {
  return menu.map(item => {
    if (item.stockCount === INFINITE_STOCK) {
      return item;
    }

    const soldQuantity = soldItems
      .filter(soldItem => soldItem.id === item.id)
      .reduce((sum, soldItem) => sum + soldItem.qty, 0);

    if (soldQuantity <= 0) {
      return item;
    }

    return applyFiniteStockAvailability(item, item.stockCount - soldQuantity);
  });
};
