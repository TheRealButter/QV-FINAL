export type Category = 'Mains' | 'Sides' | 'Drinks' | 'Dessert' | 'Bakery' | 'Specials';

export interface Variant {
  id: string;
  name: string;
  price: number;
}

export interface Addon {
  id: string;
  name: string;
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  basePrice: number;
  category: Category;
  description?: string;
  imageUrl?: string;
  variants?: Variant[];
  addons?: Addon[];
  stockCount: number; // -1 for infinite
  isAvailable: boolean;
  deletedAt?: number;
}

export interface CartItem extends MenuItem {
  cartId: string;
  selectedVariant?: Variant;
  selectedAddons: Addon[];
  notes?: string;
  qty: number;
  finalUnitPrice: number;
}

export type OrderStatus = 'completed' | 'held' | 'refunded' | 'cancelled' | 'voided';

export interface AuthEvent {
  id: string;
  action: string;
  success: boolean;
  timestamp: number;
  lockoutApplied?: boolean;
}

export interface VoidEvent {
  id: string;
  orderId?: string;
  tableName?: string;
  scope: 'item' | 'table';
  reason: string;
  reasonCode?: string;
  itemName?: string;
  qty?: number;
  impactAmount: number;
  authorizedAt: number;
}

export interface Order {
  id: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  tip: number;
  total: number;
  paymentType?: 'cash' | 'card' | 'eft' | 'split';
  status: OrderStatus;
  timestamp: number;
  splitCount: number;
  amountReceived?: number;
  changeDue?: number;
  orderName?: string; // e.g. "Table 4" or "Customer John"
  sourceHeldTableId?: string;
  shiftId?: string;
  operatorUserId?: string;
  assignedToUserId?: string;
  storeId?: string;
  voidedItemsCount?: number;
  voidedTable?: boolean;
  voidedAt?: number;
}

export type ViewState = 'pos' | 'tables' | 'history' | 'inventory' | 'manager' | 'settings';

export interface ResumableTableContext {
  id: string;
  orderName?: string;
}

export interface StoreSettings {
  name: string;
  address: string;
  phone: string;
  vatNumber?: string;
  currency: string;
  lowStockThreshold: number;
  theme?: 'light' | 'dark';
  managerPin?: string;
}

export type UserRole = 'manager' | 'cashier' | 'waiter' | 'bartender' | 'barista' | 'custom';

export type PermissionKey =
  | 'user:create'
  | 'user:update'
  | 'user:delete'
  | 'user:reset_password'
  | 'role:assign'
  | 'settings:update'
  | 'shift:open'
  | 'shift:close'
  | 'shift:approve'
  | 'shift:lock'
  | 'sale:create'
  | 'sale:void'
  | 'sale:refund'
  | 'sale:discount'
  | 'sale:override'
  | 'report:self'
  | 'report:all'
  | 'export:financial'
  | 'audit:read';

export type AccountStatus = 'active' | 'suspended' | 'deleted';
export type ShiftStatus = 'open' | 'pending_approval' | 'closed' | 'locked';

export interface RoleDefinition {
  id: string;
  name: string;
  isSystemRole: boolean;
  permissions: PermissionKey[];
  createdAt: number;
  updatedAt: number;
}

export interface UserProfile {
  id: string;
  fullName: string;
  username: string;
  email?: string;
  role: UserRole;
  customRoleId?: string;
  status: AccountStatus;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
  passwordHash: string;
  pinHash?: string;
  lastLoginAt?: number;
  failedLoginAttempts: number;
  lockoutUntil?: number;
  currentShiftId?: string;
}

export interface ShiftTotals {
  totalSales: number;
  cashSales: number;
  cardSales: number;
  mobilePaySales: number;
  tips: number;
  voids: number;
  refunds: number;
  discounts: number;
  netTotal: number;
  expectedDrawerBalance: number;
}

export interface ShiftRecord {
  id: string;
  userId: string;
  registerId: string;
  deviceId?: string;
  startedAt: number;
  endedAt?: number;
  openingFloat: number;
  cashRefunds: number;
  paidOuts: number;
  actualDrawerCount?: number;
  overShortAmount?: number;
  status: ShiftStatus;
  totals: ShiftTotals;
  approvedBy?: string;
  approvedAt?: number;
  lockedBy?: string;
  lockedAt?: number;
  notes?: string;
  handoverToUserId?: string;
  handoverAt?: number;
  storeId?: string;
}

export type StaffPresenceStatus = 'offline' | 'on_shift';

export interface StaffPresence {
  user: UserProfile;
  status: StaffPresenceStatus;
  activeShift?: ShiftRecord;
  shiftDurationMs?: number;
  todaysSales: number;
}

export interface Register {
  id: string;
  name: string;
  locationId: string;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface UserSession {
  id: string;
  userId: string;
  createdAt: number;
  lastActivityAt: number;
  expiresAt: number;
  closedAt?: number;
  deviceId?: string;
  ipAddress?: string;
}

export interface StoreSession {
  id: string;
  storeId: string;
  openedByManagerId: string;
  openedAt: number;
  isActive: boolean;
  closedAt?: number;
}

export interface AuditEvent {
  id: string;
  actorUserId: string;
  action: string;
  targetType: string;
  targetId?: string;
  timestamp: number;
  shiftId?: string;
  sessionId?: string;
  ipAddress?: string;
  deviceId?: string;
  beforeValue?: unknown;
  afterValue?: unknown;
  metadata?: Record<string, unknown>;
}
