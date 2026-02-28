import { PermissionKey, RoleDefinition, UserProfile, UserRole } from '../types';

const managerPermissions: PermissionKey[] = [
  'user:create',
  'user:update',
  'user:delete',
  'user:reset_password',
  'role:assign',
  'settings:update',
  'shift:open',
  'shift:close',
  'shift:approve',
  'shift:lock',
  'sale:create',
  'sale:void',
  'sale:refund',
  'sale:discount',
  'sale:override',
  'report:self',
  'report:all',
  'export:financial',
  'audit:read'
];

const staffDefaults: PermissionKey[] = ['shift:open', 'shift:close', 'sale:create', 'report:self'];

export const SYSTEM_ROLE_DEFAULTS: Record<UserRole, PermissionKey[]> = {
  manager: managerPermissions,
  cashier: [...staffDefaults, 'sale:void', 'sale:discount'],
  waiter: [...staffDefaults],
  bartender: [...staffDefaults],
  barista: [...staffDefaults],
  custom: [...staffDefaults]
};

export const resolvePermissions = (user: UserProfile, customRoles: RoleDefinition[] = []): Set<PermissionKey> => {
  if (user.role !== 'custom') {
    return new Set(SYSTEM_ROLE_DEFAULTS[user.role]);
  }

  const customRole = customRoles.find((role) => role.id === user.customRoleId);
  if (!customRole) {
    return new Set(SYSTEM_ROLE_DEFAULTS.custom);
  }

  return new Set(customRole.permissions);
};

export const hasPermission = (
  user: UserProfile,
  permission: PermissionKey,
  customRoles: RoleDefinition[] = []
): boolean => resolvePermissions(user, customRoles).has(permission);
