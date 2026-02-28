import * as db from '../db';
import { StaffPresence, UserProfile } from '../types';
import { verifyPassword } from '../lib/auth';

export const validatePin = async (user: UserProfile, pin: string): Promise<boolean> => {
  if (!user.pinHash) return false;
  return verifyPassword(pin, user.pinHash);
};

export const getActiveStaff = async (): Promise<UserProfile[]> => {
  const users = await db.getAllUsers();
  return users.filter((user) => user.status === 'active');
};

export const getStaffPresenceBoard = async (): Promise<StaffPresence[]> => {
  const [users, shifts, orders] = await Promise.all([db.getAllUsers(), db.getAllShifts(), db.getTodayOrders()]);
  const openShiftsByUser = new Map(shifts.filter((shift) => shift.status === 'open').map((shift) => [shift.userId, shift]));

  return users
    .filter((user) => user.status === 'active')
    .map((user) => {
      const activeShift = openShiftsByUser.get(user.id);
      const todaysSales = orders
        .filter((order) => order.status === 'completed' && order.operatorUserId === user.id)
        .reduce((sum, order) => sum + order.total, 0);

      return {
        user,
        status: activeShift ? 'on_shift' : 'offline',
        activeShift,
        shiftDurationMs: activeShift ? Date.now() - activeShift.startedAt : 0,
        todaysSales
      } as StaffPresence;
    })
    .sort((a, b) => a.user.fullName.localeCompare(b.user.fullName));
};
