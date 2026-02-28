import * as db from '../db';
import { StoreSession } from '../types';

const STORE_ID = 'main-store';

export const getActiveStoreSession = async (): Promise<StoreSession | null> => {
  const sessions = await db.getAllStoreSessions();
  return sessions.find((session) => session.storeId === STORE_ID && session.isActive) || null;
};

export const ensureStoreSession = async (managerUserId: string): Promise<StoreSession> => {
  const existing = await getActiveStoreSession();
  if (existing) return existing;

  const session: StoreSession = {
    id: `STORE-SESSION-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    storeId: STORE_ID,
    openedByManagerId: managerUserId,
    openedAt: Date.now(),
    isActive: true
  };

  await db.saveStoreSession(session);
  return session;
};

export const closeStoreSessionIfIdle = async (): Promise<void> => {
  const active = await getActiveStoreSession();
  if (!active) return;

  const shifts = await db.getAllShifts();
  const otherOpenShifts = shifts.filter((shift) => shift.status === 'open');
  if (otherOpenShifts.length > 0) return;

  await db.saveStoreSession({ ...active, isActive: false, closedAt: Date.now() });
};
