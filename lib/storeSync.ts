export type StoreEventType = 'USER_LOGIN' | 'USER_LOGOUT' | 'SHIFT_OPEN' | 'SHIFT_CLOSE' | 'TABLE_ASSIGN' | 'ORDER_CREATE';

export interface StoreEvent<T = Record<string, unknown>> {
  type: StoreEventType;
  storeId: string;
  timestamp: number;
  payload: T;
}

const CHANNEL_PREFIX = 'store-sync';

export const createStoreSync = (storeId: string) => {
  const channel = new BroadcastChannel(`${CHANNEL_PREFIX}:${storeId}`);

  const emit = <T = Record<string, unknown>>(type: StoreEventType, payload: T) => {
    const event: StoreEvent<T> = {
      type,
      storeId,
      timestamp: Date.now(),
      payload
    };
    channel.postMessage(event);
  };

  const subscribe = (handler: (event: StoreEvent) => void) => {
    const listener = (evt: MessageEvent<StoreEvent>) => handler(evt.data);
    channel.addEventListener('message', listener);
    return () => channel.removeEventListener('message', listener);
  };

  const close = () => channel.close();

  return { emit, subscribe, close };
};
