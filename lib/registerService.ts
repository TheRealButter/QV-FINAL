import * as db from '../db';
import { Register } from '../types';

const DEVICE_BINDING_KEY = 'quickserve.device.binding.v1';

export type OpeningFloatPolicy = 'required' | 'optional';

export interface DeviceBinding {
  deviceId: string;
  registerId: string;
  registerName: string;
  storeId: string;
  openingFloatPolicy: OpeningFloatPolicy;
  boundAt: number;
}

const generateDeviceId = (): string => {
  const existing = localStorage.getItem('quickserve.device.id');
  if (existing) return existing;
  const deviceId = `DEV-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  localStorage.setItem('quickserve.device.id', deviceId);
  return deviceId;
};

export const getDeviceBinding = (): DeviceBinding | null => {
  const raw = localStorage.getItem(DEVICE_BINDING_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as DeviceBinding;
  } catch {
    return null;
  }
};

export const bindDevice = async (input: {
  storeId: string;
  registerName: string;
  openingFloatPolicy: OpeningFloatPolicy;
}): Promise<DeviceBinding> => {
  const now = Date.now();
  const deviceId = generateDeviceId();
  const registerId = `REG-${deviceId.slice(-4)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  const register: Register = {
    id: registerId,
    name: input.registerName,
    locationId: input.storeId,
    isActive: true,
    createdAt: now,
    updatedAt: now
  };

  await db.saveRegister(register);

  const binding: DeviceBinding = {
    deviceId,
    registerId,
    registerName: input.registerName,
    storeId: input.storeId,
    openingFloatPolicy: input.openingFloatPolicy,
    boundAt: now
  };

  localStorage.setItem(DEVICE_BINDING_KEY, JSON.stringify(binding));
  return binding;
};

export const validateRegister = async (binding: DeviceBinding): Promise<boolean> => {
  const registers = await db.getAllRegisters();
  return registers.some((register) => register.id === binding.registerId && register.isActive);
};

export const enforceSingleShift = async (registerId: string, userId: string): Promise<{ ok: boolean; error?: string }> => {
  const shifts = await db.getAllShifts();
  const openShifts = shifts.filter((shift) => shift.status === 'open');

  const openByRegister = openShifts.find((shift) => shift.registerId === registerId && shift.userId !== userId);
  if (openByRegister) {
    return { ok: false, error: 'This register already has an open shift. Close it before opening a new one.' };
  }

  const openByUserOtherRegister = openShifts.find((shift) => shift.userId === userId && shift.registerId !== registerId);
  if (openByUserOtherRegister) {
    return { ok: false, error: 'You already have an open shift on another register.' };
  }

  return { ok: true };
};

export const resetDeviceBinding = (): void => {
  localStorage.removeItem(DEVICE_BINDING_KEY);
};
