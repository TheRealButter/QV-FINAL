export type OrderState = 'OPEN' | 'PAID' | 'CLOSED' | 'VOID';

const allowedTransitions: Record<OrderState, OrderState[]> = {
  OPEN: ['PAID', 'VOID'],
  PAID: ['CLOSED'],
  CLOSED: [],
  VOID: []
};

export const validateOrderTransition = (current: OrderState, next: OrderState): void => {
  if (!allowedTransitions[current].includes(next)) {
    throw new Error(`Invalid transition ${current} → ${next}`);
  }
};
