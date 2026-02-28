import {
  Order,
  MenuItem,
  StoreSettings,
  AuthEvent,
  VoidEvent,
  UserProfile,
  RoleDefinition,
  ShiftRecord,
  UserSession,
  AuditEvent,
  Register,
  StoreSession
} from './types';

const DB_NAME = 'QuickServe_V3';
const STORES = {
  ORDERS: 'orders',
  MENU: 'menu',
  SETTINGS: 'settings',
  AUTH_EVENTS: 'authEvents',
  VOID_EVENTS: 'voidEvents',
  USERS: 'users',
  ROLES: 'roles',
  SHIFTS: 'shifts',
  SESSIONS: 'sessions',
  AUDIT_EVENTS: 'auditEvents',
  REGISTERS: 'registers',
  STORE_SESSIONS: 'storeSessions'
};
const VERSION = 8;

export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, VERSION);
    request.onupgradeneeded = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORES.ORDERS)) {
        db.createObjectStore(STORES.ORDERS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.MENU)) {
        db.createObjectStore(STORES.MENU, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.AUTH_EVENTS)) {
        db.createObjectStore(STORES.AUTH_EVENTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.VOID_EVENTS)) {
        db.createObjectStore(STORES.VOID_EVENTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.USERS)) {
        db.createObjectStore(STORES.USERS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.ROLES)) {
        db.createObjectStore(STORES.ROLES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.SHIFTS)) {
        db.createObjectStore(STORES.SHIFTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.SESSIONS)) {
        db.createObjectStore(STORES.SESSIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.AUDIT_EVENTS)) {
        db.createObjectStore(STORES.AUDIT_EVENTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.REGISTERS)) {
        db.createObjectStore(STORES.REGISTERS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.STORE_SESSIONS)) {
        db.createObjectStore(STORES.STORE_SESSIONS, { keyPath: 'id' });
      }

    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const saveOrder = async (order: Order): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.ORDERS, 'readwrite');
    const store = tx.objectStore(STORES.ORDERS);
    store.put(order);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const deleteOrder = async (orderId: string): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.ORDERS, 'readwrite');
    const store = tx.objectStore(STORES.ORDERS);
    store.delete(orderId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getAllOrders = async (): Promise<Order[]> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.ORDERS, 'readonly');
    const store = tx.objectStore(STORES.ORDERS);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result.sort((a: Order, b: Order) => b.timestamp - a.timestamp));
    request.onerror = () => reject(request.error);
  });
};

export const getTodayOrders = async (): Promise<Order[]> => {
  const orders = await getAllOrders();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startTimestamp = startOfDay.getTime();
  return orders.filter(o => o.timestamp >= startTimestamp);
};

export const clearAllData = async (): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      [
        STORES.ORDERS,
        STORES.MENU,
        STORES.SETTINGS,
        STORES.AUTH_EVENTS,
        STORES.VOID_EVENTS,
        STORES.USERS,
        STORES.ROLES,
        STORES.SHIFTS,
        STORES.SESSIONS,
        STORES.AUDIT_EVENTS,
        STORES.REGISTERS,
        STORES.STORE_SESSIONS
      ],
      'readwrite'
    );
    tx.objectStore(STORES.ORDERS).clear();
    tx.objectStore(STORES.MENU).clear();
    tx.objectStore(STORES.SETTINGS).clear();
    tx.objectStore(STORES.AUTH_EVENTS).clear();
    tx.objectStore(STORES.VOID_EVENTS).clear();
    tx.objectStore(STORES.USERS).clear();
    tx.objectStore(STORES.ROLES).clear();
    tx.objectStore(STORES.SHIFTS).clear();
    tx.objectStore(STORES.SESSIONS).clear();
    tx.objectStore(STORES.AUDIT_EVENTS).clear();
    tx.objectStore(STORES.REGISTERS).clear();
    tx.objectStore(STORES.STORE_SESSIONS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const saveMenu = async (menu: MenuItem[]): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.MENU, 'readwrite');
    const store = tx.objectStore(STORES.MENU);
    store.clear();
    menu.forEach(item => store.add(item));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const saveAuthEvent = async (event: AuthEvent): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.AUTH_EVENTS, 'readwrite');
    tx.objectStore(STORES.AUTH_EVENTS).put(event);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getAllAuthEvents = async (): Promise<AuthEvent[]> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.AUTH_EVENTS, 'readonly');
    const req = tx.objectStore(STORES.AUTH_EVENTS).getAll();
    req.onsuccess = () => resolve(req.result.sort((a: AuthEvent, b: AuthEvent) => b.timestamp - a.timestamp));
    req.onerror = () => reject(req.error);
  });
};

export const getTodayAuthEvents = async (): Promise<AuthEvent[]> => {
  const all = await getAllAuthEvents();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return all.filter(a => a.timestamp >= start.getTime());
};

export const saveVoidEvent = async (event: VoidEvent): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.VOID_EVENTS, 'readwrite');
    tx.objectStore(STORES.VOID_EVENTS).put(event);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getAllVoidEvents = async (): Promise<VoidEvent[]> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.VOID_EVENTS, 'readonly');
    const req = tx.objectStore(STORES.VOID_EVENTS).getAll();
    req.onsuccess = () => resolve(req.result.sort((a: VoidEvent, b: VoidEvent) => b.authorizedAt - a.authorizedAt));
    req.onerror = () => reject(req.error);
  });
};

export const getTodayVoidEvents = async (): Promise<VoidEvent[]> => {
  const all = await getAllVoidEvents();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return all.filter(v => v.authorizedAt >= start.getTime());
};

export const getMenu = async (): Promise<MenuItem[]> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORES.MENU, 'readonly');
    const store = tx.objectStore(STORES.MENU);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
  });
};

export const getSettings = async (): Promise<StoreSettings | null> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORES.SETTINGS, 'readonly');
    const store = tx.objectStore(STORES.SETTINGS);
    const request = store.get('main');
    request.onsuccess = () => resolve(request.result || null);
  });
};

export const saveSettings = async (settings: StoreSettings): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.SETTINGS, 'readwrite');
    const store = tx.objectStore(STORES.SETTINGS);
    store.put({ ...settings, id: 'main' });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const saveUser = async (user: UserProfile): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.USERS, 'readwrite');
    tx.objectStore(STORES.USERS).put(user);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getAllUsers = async (): Promise<UserProfile[]> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.USERS, 'readonly');
    const req = tx.objectStore(STORES.USERS).getAll();
    req.onsuccess = () => resolve(req.result.sort((a: UserProfile, b: UserProfile) => b.createdAt - a.createdAt));
    req.onerror = () => reject(req.error);
  });
};

export const saveRole = async (role: RoleDefinition): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.ROLES, 'readwrite');
    tx.objectStore(STORES.ROLES).put(role);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getAllRoles = async (): Promise<RoleDefinition[]> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.ROLES, 'readonly');
    const req = tx.objectStore(STORES.ROLES).getAll();
    req.onsuccess = () => resolve(req.result.sort((a: RoleDefinition, b: RoleDefinition) => a.name.localeCompare(b.name)));
    req.onerror = () => reject(req.error);
  });
};

export const saveShift = async (shift: ShiftRecord): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.SHIFTS, 'readwrite');
    tx.objectStore(STORES.SHIFTS).put(shift);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getAllShifts = async (): Promise<ShiftRecord[]> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.SHIFTS, 'readonly');
    const req = tx.objectStore(STORES.SHIFTS).getAll();
    req.onsuccess = () => resolve(req.result.sort((a: ShiftRecord, b: ShiftRecord) => b.startedAt - a.startedAt));
    req.onerror = () => reject(req.error);
  });
};

export const saveSession = async (session: UserSession): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.SESSIONS, 'readwrite');
    tx.objectStore(STORES.SESSIONS).put(session);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getAllSessions = async (): Promise<UserSession[]> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.SESSIONS, 'readonly');
    const req = tx.objectStore(STORES.SESSIONS).getAll();
    req.onsuccess = () => resolve(req.result.sort((a: UserSession, b: UserSession) => b.createdAt - a.createdAt));
    req.onerror = () => reject(req.error);
  });
};

export const saveAuditEvent = async (event: AuditEvent): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.AUDIT_EVENTS, 'readwrite');
    tx.objectStore(STORES.AUDIT_EVENTS).put(event);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getAllAuditEvents = async (): Promise<AuditEvent[]> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.AUDIT_EVENTS, 'readonly');
    const req = tx.objectStore(STORES.AUDIT_EVENTS).getAll();
    req.onsuccess = () => resolve(req.result.sort((a: AuditEvent, b: AuditEvent) => b.timestamp - a.timestamp));
    req.onerror = () => reject(req.error);
  });
};


export const saveRegister = async (register: Register): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.REGISTERS, 'readwrite');
    tx.objectStore(STORES.REGISTERS).put(register);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getAllRegisters = async (): Promise<Register[]> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.REGISTERS, 'readonly');
    const req = tx.objectStore(STORES.REGISTERS).getAll();
    req.onsuccess = () => resolve(req.result.sort((a: Register, b: Register) => a.name.localeCompare(b.name)));
    req.onerror = () => reject(req.error);
  });
};


export const saveStoreSession = async (session: StoreSession): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.STORE_SESSIONS, 'readwrite');
    tx.objectStore(STORES.STORE_SESSIONS).put(session);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getAllStoreSessions = async (): Promise<StoreSession[]> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.STORE_SESSIONS, 'readonly');
    const req = tx.objectStore(STORES.STORE_SESSIONS).getAll();
    req.onsuccess = () => resolve(req.result.sort((a: StoreSession, b: StoreSession) => b.openedAt - a.openedAt));
    req.onerror = () => reject(req.error);
  });
};
