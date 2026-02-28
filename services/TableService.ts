import * as db from '../db';
import { Order } from '../types';

export const getOpenTablesByUser = async (userId: string): Promise<Order[]> => {
  const orders = await db.getAllOrders();
  return orders.filter((order) => order.status === 'held' && order.assignedToUserId === userId);
};

export const assignTableToUser = async (orderId: string, userId: string): Promise<void> => {
  const orders = await db.getAllOrders();
  const order = orders.find((candidate) => candidate.id === orderId);
  if (!order) return;
  await db.saveOrder({ ...order, assignedToUserId: userId });
};

export const transferOpenTables = async (fromUserId: string, toUserId: string): Promise<number> => {
  const tables = await getOpenTablesByUser(fromUserId);
  await Promise.all(tables.map((table) => db.saveOrder({ ...table, assignedToUserId: toUserId })));
  return tables.length;
};
