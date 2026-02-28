import { ShiftRecord } from '../types';
import * as db from '../db';

export const getActiveShift = async (): Promise<ShiftRecord | null> => {
  const shifts = await db.getAllShifts();
  return shifts.find((shift) => shift.status === 'open') || null;
};

export const createShift = async (shift: ShiftRecord): Promise<ShiftRecord> => {
  await db.saveShift(shift);
  return shift;
};

export async function startShift(nextShift: ShiftRecord): Promise<ShiftRecord> {
  const active = await getActiveShift();
  if (active) {
    throw new Error('Shift already open');
  }

  return createShift(nextShift);
}
