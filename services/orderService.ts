import * as db from '../db';
import { CartItem, MenuItem, Order, ShiftRecord } from '../types';
import { applyCheckoutStockAdjustments } from '../lib/inventory';
import { validateOrderTransition } from '../lib/orderStateMachine';

const getProduct = async (productId: string): Promise<MenuItem | undefined> => {
  const menu = await db.getMenu();
  return menu.find((item) => item.id === productId);
};

export const validateStock = async (items: CartItem[]): Promise<void> => {
  for (const item of items) {
    const product = await getProduct(item.id);
    if (!product) throw new Error('Product missing');
    if (product.stockCount >= 0 && product.stockCount < item.qty) {
      throw new Error(`${product.name} out of stock`);
    }
  }
};

export const processOrderCheckout = async (
  order: Order,
  activeShift: ShiftRecord,
  menu: MenuItem[],
  activeVoidedItemsCount: number
): Promise<{ updatedOrder: Order; updatedShift: ShiftRecord; newMenu: MenuItem[] }> => {
  validateOrderTransition('OPEN', 'PAID');

  await validateStock(order.items);

  const updatedOrder: Order = {
    ...order,
    status: 'completed',
    voidedItemsCount: activeVoidedItemsCount,
    shiftId: activeShift.id,
    operatorUserId: activeShift.userId,
    assignedToUserId: activeShift.userId
  };

  await db.saveOrder(updatedOrder);

  const paymentType = order.paymentType || 'cash';
  const nextTotals = {
    ...activeShift.totals,
    totalSales: activeShift.totals.totalSales + order.total,
    cashSales: activeShift.totals.cashSales + (paymentType === 'cash' ? order.total : 0),
    cardSales: activeShift.totals.cardSales + (paymentType === 'card' ? order.total : 0),
    mobilePaySales: activeShift.totals.mobilePaySales + (paymentType === 'eft' ? order.total : 0),
    tips: activeShift.totals.tips + order.tip,
    discounts: activeShift.totals.discounts + order.discount,
    netTotal: activeShift.totals.netTotal + order.total - order.tip
  };

  const updatedShift: ShiftRecord = {
    ...activeShift,
    totals: {
      ...nextTotals,
      expectedDrawerBalance: activeShift.openingFloat + nextTotals.cashSales - activeShift.cashRefunds - activeShift.paidOuts
    }
  };

  await db.saveShift(updatedShift);

  const newMenu = applyCheckoutStockAdjustments(menu, order.items);
  await db.saveMenu(newMenu);

  validateOrderTransition('PAID', 'CLOSED');

  return { updatedOrder, updatedShift, newMenu };
};
