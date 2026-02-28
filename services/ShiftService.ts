import * as db from '../db';
import { ShiftRecord, ShiftTotals, UserProfile } from '../types';

const zeroTotals = (openingFloat: number): ShiftTotals => ({
  totalSales: 0,
  cashSales: 0,
  cardSales: 0,
  mobilePaySales: 0,
  tips: 0,
  voids: 0,
  refunds: 0,
  discounts: 0,
  netTotal: 0,
  expectedDrawerBalance: openingFloat
});

export const getOpenShiftByUser = async (userId: string): Promise<ShiftRecord | null> => {
  const shifts = await db.getAllShifts();
  return shifts.find((shift) => shift.userId === userId && shift.status === 'open') || null;
};

export const ensureShiftForUser = async (
  user: UserProfile,
  registerId: string,
  deviceId: string,
  openingFloatPolicy: 'required' | 'optional' = 'required'
): Promise<ShiftRecord> => {
  const existing = await getOpenShiftByUser(user.id);
  if (existing) return existing;

  const openingFloat = openingFloatPolicy === 'required' ? 200 : 0;
  const shift: ShiftRecord = {
    id: `SHIFT-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    userId: user.id,
    registerId,
    deviceId,
    startedAt: Date.now(),
    openingFloat,
    cashRefunds: 0,
    paidOuts: 0,
    status: 'open',
    totals: zeroTotals(openingFloat)
  };

  await db.saveShift(shift);
  await db.saveUser({ ...user, currentShiftId: shift.id, updatedAt: Date.now() });
  return shift;
};

export const closeShiftForUser = async (user: UserProfile, actualDrawerCount = 0, notes?: string): Promise<ShiftRecord | null> => {
  const openShift = await getOpenShiftByUser(user.id);
  if (!openShift) return null;

  const expectedDrawerBalance = openShift.openingFloat + openShift.totals.cashSales - openShift.cashRefunds - openShift.paidOuts;
  const closed: ShiftRecord = {
    ...openShift,
    endedAt: Date.now(),
    actualDrawerCount,
    overShortAmount: actualDrawerCount - expectedDrawerBalance,
    notes,
    status: 'closed',
    totals: {
      ...openShift.totals,
      expectedDrawerBalance
    }
  };

  await db.saveShift(closed);
  await db.saveUser({ ...user, currentShiftId: undefined, updatedAt: Date.now() });
  return closed;
};
