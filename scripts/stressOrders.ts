import * as db from '../db';
import { Order } from '../types';

async function createOrder(order: Order): Promise<void> {
  await db.saveOrder(order);
}

async function run(): Promise<void> {
  for (let i = 0; i < 200; i += 1) {
    await createOrder({
      id: crypto.randomUUID(),
      items: [],
      subtotal: 0,
      discount: 0,
      tip: 0,
      total: 0,
      paymentType: 'cash',
      status: 'completed',
      timestamp: Date.now(),
      splitCount: 1,
      orderName: `stress-${i}`
    });
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
