import * as db from '../db';
import { UserProfile, UserRole } from '../types';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

const toHex = (buffer: ArrayBuffer): string => {
  return Array.from(new Uint8Array(buffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
};

export const hashPassword = async (plain: string): Promise<string> => {
  const data = new TextEncoder().encode(plain);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toHex(digest);
};

export const verifyPassword = async (plain: string, hash: string): Promise<boolean> => {
  const computed = await hashPassword(plain);
  return computed === hash;
};

export const seedDefaultManager = async (): Promise<void> => {
  const users = await db.getAllUsers();
  const now = Date.now();
  const defaultManagerPinHash = await hashPassword('0000');
  const managerUser = users.find((user) => user.username.toLowerCase() === 'manager');

  if (!managerUser) {
    const defaultManager: UserProfile = {
      id: 'USR-MANAGER-LOCAL',
      fullName: 'Default Manager',
      username: 'manager',
      role: 'manager' as UserRole,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      passwordHash: defaultManagerPinHash,
      pinHash: defaultManagerPinHash,
      failedLoginAttempts: 0
    };
    await db.saveUser(defaultManager);
  } else if (!managerUser.pinHash) {
    await db.saveUser({
      ...managerUser,
      pinHash: defaultManagerPinHash,
      updatedAt: now
    });
  }

  const defaultCashierPinHash = await hashPassword('0000');
  const cashierUser = users.find((user) => user.username.toLowerCase() === 'cashier1');
  if (!cashierUser) {
    const defaultCashier: UserProfile = {
      id: 'USR-CASHIER-LOCAL',
      fullName: 'Default Cashier',
      username: 'cashier1',
      role: 'cashier' as UserRole,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      passwordHash: defaultCashierPinHash,
      pinHash: defaultCashierPinHash,
      failedLoginAttempts: 0
    };
    await db.saveUser(defaultCashier);
  } else if (!cashierUser.pinHash) {
    await db.saveUser({
      ...cashierUser,
      pinHash: defaultCashierPinHash,
      updatedAt: now
    });
  }
};

export const loginWithCredentials = async (username: string, password: string): Promise<{ user?: UserProfile; error?: string }> => {
  const users = await db.getAllUsers();
  const user = users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.status === 'active');

  if (!user) {
    return { error: 'Invalid username or password.' };
  }

  if (user.lockoutUntil && user.lockoutUntil > Date.now()) {
    return { error: 'Account locked. Ask manager to reset or wait for lockout expiry.' };
  }

  if (!user.passwordHash) {
    return { error: 'Password is not configured for this user. Ask manager to complete setup.' };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    const lockoutUntil = attempts >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_MS : undefined;
    await db.saveUser({
      ...user,
      failedLoginAttempts: attempts,
      lockoutUntil,
      updatedAt: Date.now()
    });

    await db.saveAuthEvent({
      id: `AUTH-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      action: 'login_failed',
      success: false,
      lockoutApplied: Boolean(lockoutUntil),
      timestamp: Date.now()
    });

    return { error: lockoutUntil ? 'Account locked after too many failed attempts.' : 'Invalid username or password.' };
  }

  const nextUser: UserProfile = {
    ...user,
    failedLoginAttempts: 0,
    lockoutUntil: undefined,
    lastLoginAt: Date.now(),
    updatedAt: Date.now()
  };

  await db.saveUser(nextUser);
  await db.saveAuthEvent({
    id: `AUTH-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    action: 'login_success',
    success: true,
    timestamp: Date.now()
  });

  return { user: nextUser };
};
