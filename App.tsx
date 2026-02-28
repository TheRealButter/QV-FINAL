import React, { useState, useEffect, useCallback } from 'react';
import { ViewState, MenuItem, Order, StoreSettings, UserProfile, UserSession, StaffPresence, ShiftRecord } from './types';
import * as db from './db';

import Sidebar from './components/Sidebar';
import POSView from './views/POSView';
import HistoryView from './views/HistoryView';
import TablesView from './views/TablesView';
import InventoryView from './views/InventoryView';
import ManagerView from './views/ManagerView';
import SettingsView from './views/SettingsView';
import StaffBoard from './components/StaffBoard';
import RegisterSetupOverlay from './components/RegisterSetupOverlay';
import TerminalLockOverlay from './components/TerminalLockOverlay';
import ShiftReportModal, { ShiftReportPayload } from './components/ShiftReportModal';
import PinOverlay from './components/PinOverlay';
import { seedDefaultManager } from './lib/auth';
import { createUserSession, closeUserSession, touchSession } from './lib/session';
import { DeviceBinding, getDeviceBinding, validateRegister } from './lib/registerService';
import { validatePin, getStaffPresenceBoard } from './services/StaffService';
import { closeShiftForUser, ensureShiftForUser, getOpenShiftByUser } from './services/ShiftService';
import { getOpenTablesByUser } from './services/TableService';
import { createStoreSync } from './lib/storeSync';
import { closeStoreSessionIfIdle, ensureStoreSession, getActiveStoreSession } from './services/StoreSessionService';

const DEFAULT_SETTINGS: StoreSettings = {
  name: 'QuickServe Waterfront',
  address: 'Shop 12, Victoria Wharf, Cape Town',
  phone: '021 555 1234',
  vatNumber: '4500123987',
  currency: 'R',
  lowStockThreshold: 10,
  theme: 'dark',
  managerPin: '000'
};

const BUILD_COMMIT_SHA = (import.meta.env.VITE_APP_COMMIT_SHA || 'dev').slice(0, 7);
const BUILD_DATE = import.meta.env.VITE_APP_BUILD_DATE || new Date().toISOString();

const INITIAL_MENU: MenuItem[] = [
  { id: '1', name: 'Original Burger', basePrice: 85, category: 'Mains', stockCount: 50, isAvailable: true, description: 'Flame grilled beef patty with secret sauce', variants: [{id: 'v1', name: 'Single', price: 0}, {id: 'v2', name: 'Double', price: 35}], addons: [{id: 'a1', name: 'Cheese', price: 10}, {id: 'a2', name: 'Bacon', price: 15}] },
  { id: '2', name: 'Spicy Wings', basePrice: 75, category: 'Mains', stockCount: 30, isAvailable: true, description: '6 pieces of peri-peri wings' },
  { id: '3', name: 'Hand-Cut Fries', basePrice: 35, category: 'Sides', stockCount: 100, isAvailable: true, variants: [{id: 's1', name: 'Regular', price: 0}, {id: 's2', name: 'Large', price: 15}] },
  { id: '4', name: 'Cappuccino', basePrice: 32, category: 'Drinks', stockCount: -1, isAvailable: true },
  { id: '5', name: 'Craft Beer', basePrice: 45, category: 'Drinks', stockCount: 24, isAvailable: true }
];

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('pos');
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [heldOrdersCount, setHeldOrdersCount] = useState(0);
  const [targetView, setTargetView] = useState<ViewState>('pos');
  const [resumeTableOrder, setResumeTableOrder] = useState<Order | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [staffPresence, setStaffPresence] = useState<StaffPresence[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [showLoginOverlay, setShowLoginOverlay] = useState(false);
  const [loginRequirement, setLoginRequirement] = useState<'manager' | 'any'>('any');
  const [activeSession, setActiveSession] = useState<UserSession | null>(null);
  const [deviceBinding, setDeviceBinding] = useState<DeviceBinding | null>(null);
  const [terminalLocked, setTerminalLocked] = useState(true);
  const [lockReason, setLockReason] = useState<'logout' | 'shift_end' | 'idle_timeout' | 'manual'>('manual');
  const [lastActivityAt, setLastActivityAt] = useState(Date.now());
  const [pendingShiftReport, setPendingShiftReport] = useState<ShiftReportPayload | null>(null);
  const [storeSessionActive, setStoreSessionActive] = useState(false);
  const [managerGateTargetView, setManagerGateTargetView] = useState<ViewState | null>(null);
  const storeId = 'main-store';

  const refreshHeldOrdersCount = useCallback(async (user?: UserProfile | null) => {
    const orders = await db.getAllOrders();
    const heldOrders = orders.filter((order) => {
      if (order.status !== 'held') return false;
      if (user?.role === 'manager') return true;
      return Boolean(user?.id) && order.assignedToUserId === user.id;
    });
    setHeldOrdersCount(heldOrders.length);
  }, []);

  const updateThemeMeta = useCallback((theme: 'light' | 'dark') => {
    const meta = document.getElementById('theme-meta');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#050505' : '#ffffff');

    const root = window.document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, []);

  const reloadUsers = useCallback(async () => {
    const [users, presence, activeStoreSession] = await Promise.all([
      db.getAllUsers(),
      getStaffPresenceBoard(),
      getActiveStoreSession()
    ]);
    setAllUsers(users.filter((user) => user.status !== 'deleted'));
    setStaffPresence(presence);
    setStoreSessionActive(Boolean(activeStoreSession));
  }, []);

  useEffect(() => {
    updateThemeMeta(settings.theme || 'dark');
  }, [settings.theme, updateThemeMeta]);

  useEffect(() => {
    const load = async () => {
      await seedDefaultManager();
      const [storedMenu, storedSettings, allOrders] = await Promise.all([
        db.getMenu(),
        db.getSettings(),
        db.getAllOrders()
      ]);

      setMenu(storedMenu.length ? storedMenu : INITIAL_MENU);
      if (storedSettings) setSettings({ ...DEFAULT_SETTINGS, ...storedSettings, managerPin: storedSettings.managerPin || '000' });
      setHeldOrdersCount(allOrders.filter((o) => o.status === 'held').length);
      await reloadUsers();

      const binding = getDeviceBinding();
      if (binding && await validateRegister(binding)) {
        setDeviceBinding(binding);
      }

      if (!storedMenu.length) await db.saveMenu(INITIAL_MENU);
      setAuthReady(true);
      setShowLoginOverlay(true);
    };

    load();
  }, [reloadUsers]);


  useEffect(() => {
    const sync = createStoreSync(storeId);
    const unsubscribe = sync.subscribe(() => {
      reloadUsers();
      refreshHeldOrdersCount(currentUser);
    });

    return () => {
      unsubscribe();
      sync.close();
    };
  }, [reloadUsers, refreshHeldOrdersCount, currentUser]);

  useEffect(() => {
    refreshHeldOrdersCount(currentUser);
  }, [currentUser, refreshHeldOrdersCount]);
  const toggleTheme = () => {
    const newTheme = settings.theme === 'dark' ? 'light' : 'dark';
    const newSettings = { ...settings, theme: newTheme };
    setSettings(newSettings);
    db.saveSettings(newSettings);
  };

  const openManagerGate = (v: ViewState) => {
    setTargetView(v);
    setManagerGateTargetView(v);
  };

  const validateManagerPin = useCallback(async (pin: string): Promise<boolean> => {
    for (const user of allUsers) {
      if (user.role !== 'manager' || user.status !== 'active') continue;
      if (await validatePin(user, pin)) return true;
    }
    return false;
  }, [allUsers]);

  const handleNav = (v: ViewState) => {
    if (['manager', 'inventory', 'settings'].includes(v)) {
      if (currentUser?.role === 'manager') {
        setView(v);
        return;
      }
      openManagerGate(v);
      return;
    }

    setView(v);
  };

  const requestLogin = (requireManager = false, lockTerminalSession = true) => {
    setLoginRequirement(requireManager ? 'manager' : 'any');
    if (lockTerminalSession) {
      setLockReason('manual');
      setTerminalLocked(true);
    }
    reloadUsers().catch(() => undefined);
    setShowLoginOverlay(true);
  };

  const closeManagerGate = () => {
    setManagerGateTargetView(null);
  };

  const authorizeManagerGate = async () => {
    if (!managerGateTargetView) return;
    setView(managerGateTargetView);
    setManagerGateTargetView(null);
  };

  const handleStaffAuthenticate = async (user: UserProfile, pin: string): Promise<{ success: boolean; error?: string }> => {
    if (loginRequirement === 'manager' && user.role !== 'manager') {
      return { success: false, error: 'Manager login is required for this action.' };
    }

    const activeStoreSession = await getActiveStoreSession();
    if (!activeStoreSession && user.role !== 'manager') {
      return { success: false, error: 'Store locked. Manager must login first.' };
    }

    const valid = await validatePin(user, pin);
    if (!valid) return { success: false, error: 'Invalid PIN.' };

    if (!deviceBinding?.registerId) return { success: false, error: 'Terminal register binding is required.' };

    const openShift = await getOpenShiftByUser(user.id);
    if (openShift && openShift.deviceId && openShift.deviceId !== (deviceBinding.deviceId || 'web-terminal')) {
      return { success: false, error: 'This staff profile is already signed in on another terminal.' };
    }

    const session = await createUserSession(user, deviceBinding.deviceId || 'web-terminal');
    await ensureShiftForUser(user, deviceBinding.registerId, deviceBinding.deviceId || 'web-terminal', deviceBinding.openingFloatPolicy);

    if (user.role === 'manager') {
      await ensureStoreSession(user.id);
      setStoreSessionActive(true);
    }

    setCurrentUser(user);
    setActiveSession(session);
    setShowLoginOverlay(false);
    setTerminalLocked(false);
    if (loginRequirement === 'manager') {
      setView(targetView);
    }

    const sync = createStoreSync(storeId);
    sync.emit('USER_LOGIN', { userId: user.id, registerId: deviceBinding.registerId });
    sync.emit('SHIFT_OPEN', { userId: user.id, registerId: deviceBinding.registerId });
    sync.close();

    await reloadUsers();
    return { success: true };
  };

  const handleStaffLogoutAttempt = async (user: UserProfile): Promise<{ success: boolean; error?: string }> => {
    const openTables = await getOpenTablesByUser(user.id);
    if (openTables.length > 0) {
      return { success: false, error: `You cannot end shift. ${openTables.length} open tables must be closed or transferred.` };
    }

    await closeShiftForUser(user, 0, 'Auto-closed from staff board logout');

    if (currentUser?.id === user.id) {
      if (activeSession) {
        const closed = await closeUserSession(activeSession, user.id);
        setActiveSession(closed);
      }
      setCurrentUser(null);
      setLockReason('logout');
      setTerminalLocked(true);
    }

    const sync = createStoreSync(storeId);
    sync.emit('SHIFT_CLOSE', { userId: user.id });
    sync.emit('USER_LOGOUT', { userId: user.id });
    sync.close();

    await closeStoreSessionIfIdle();
    const activeStoreSession = await getActiveStoreSession();
    setStoreSessionActive(Boolean(activeStoreSession));

    await reloadUsers();
    return { success: true };
  };



  useEffect(() => {
    if (!activeSession || !currentUser) return;

    const interval = window.setInterval(() => {
      touchSession(activeSession).then(setActiveSession).catch(() => undefined);
    }, 60_000);

    return () => window.clearInterval(interval);
  }, [activeSession, currentUser]);


  useEffect(() => {
    const updateActivity = () => setLastActivityAt(Date.now());
    window.addEventListener('pointerdown', updateActivity);
    window.addEventListener('keydown', updateActivity);
    window.addEventListener('touchstart', updateActivity);
    return () => {
      window.removeEventListener('pointerdown', updateActivity);
      window.removeEventListener('keydown', updateActivity);
      window.removeEventListener('touchstart', updateActivity);
    };
  }, []);

  useEffect(() => {
    if (!currentUser || terminalLocked) return;
    const IDLE_TIMEOUT_MS = 5 * 60 * 1000;
    const timer = window.setInterval(() => {
      const idleFor = Date.now() - lastActivityAt;
      if (idleFor >= IDLE_TIMEOUT_MS) {
        setLockReason('idle_timeout');
        setTerminalLocked(true);
        requestLogin(false);
      }
    }, 30_000);

    return () => window.clearInterval(timer);
  }, [currentUser, terminalLocked, lastActivityAt]);

  const buildShiftReportPayload = async (user: UserProfile, shift: ShiftRecord): Promise<ShiftReportPayload> => {
    const [orders, voidEvents] = await Promise.all([db.getAllOrders(), db.getAllVoidEvents()]);
    const completedOrders = orders.filter((order) => order.status === 'completed' && (order.shiftId === shift.id || order.operatorUserId === user.id));
    const relatedOrderIds = new Set(completedOrders.map((order) => order.id));
    const relatedVoids = voidEvents.filter((event) => (event.orderId && relatedOrderIds.has(event.orderId)) || !event.orderId);

    const totalItemsSold = completedOrders.reduce((sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0);
    const totalTips = completedOrders.reduce((sum, order) => sum + (order.tip || 0), 0);
    const totalSales = completedOrders.reduce((sum, order) => sum + order.total, 0);
    const totalVoids = relatedVoids.reduce((sum, event) => sum + event.impactAmount, 0);

    const reportText = [
      `SHIFT CLOSE REPORT`,
      `${user.fullName} (${user.role})`,
      `${new Date(shift.startedAt).toLocaleString()} -> ${new Date().toLocaleString()}`,
      '',
      `Sales: ${settings.currency}${totalSales.toFixed(2)}`,
      `Tips: ${settings.currency}${totalTips.toFixed(2)}`,
      `Voids: ${settings.currency}${totalVoids.toFixed(2)}`,
      `Items: ${totalItemsSold}`,
      '',
      'Completed Orders',
      ...completedOrders.map((order) => `- ${order.orderName || order.id}: ${settings.currency}${order.total.toFixed(2)} (${order.items.reduce((sum, item) => sum + item.quantity, 0)} items)`),
      '',
      'Void Events',
      ...relatedVoids.map((event) => `- ${event.scope.toUpperCase()} ${event.itemName || event.tableName || event.orderId || 'N/A'}: ${settings.currency}${event.impactAmount.toFixed(2)} (${event.reason})`)
    ].join('\n');

    return {
      user,
      shift,
      completedOrders,
      voidEvents: relatedVoids,
      totalItemsSold,
      totalTips,
      totalVoids,
      totalSales,
      reportText
    };
  };

  const completeShiftLogout = async (payload: ShiftReportPayload) => {
    await closeShiftForUser(payload.user, 0, 'Closed from shift report logout');

    if (activeSession && currentUser?.id === payload.user.id) {
      const closed = await closeUserSession(activeSession, payload.user.id);
      setActiveSession(closed);
    }

    if (currentUser?.id === payload.user.id) {
      setCurrentUser(null);
      setLockReason('logout');
      setTerminalLocked(true);
    }

    setPendingShiftReport(null);

    const sync = createStoreSync(storeId);
    sync.emit('SHIFT_CLOSE', { userId: payload.user.id });
    sync.emit('USER_LOGOUT', { userId: payload.user.id });
    sync.close();

    await closeStoreSessionIfIdle();
    const activeStoreSession = await getActiveStoreSession();
    setStoreSessionActive(Boolean(activeStoreSession));

    await reloadUsers();
    requestLogin(false);
  };

  const handleLogout = async () => {
    if (!currentUser) return;

    const openTables = await getOpenTablesByUser(currentUser.id);
    if (openTables.length > 0) {
      window.alert(`You cannot end shift. ${openTables.length} unsettled bills/open tables must be closed or transferred.`);
      setView('tables');
      return;
    }

    const openShift = await getOpenShiftByUser(currentUser.id);
    if (!openShift) {
      if (activeSession) {
        const closed = await closeUserSession(activeSession, currentUser.id);
        setActiveSession(closed);
      }
      setCurrentUser(null);
      setLockReason('logout');
      setTerminalLocked(true);

      const sync = createStoreSync(storeId);
      sync.emit('USER_LOGOUT', { userId: currentUser.id });
      sync.close();

      await closeStoreSessionIfIdle();
      const activeStoreSession = await getActiveStoreSession();
      setStoreSessionActive(Boolean(activeStoreSession));

      await reloadUsers();
      requestLogin(false);
      return;
    }

    const payload = await buildShiftReportPayload(currentUser, openShift);
    setPendingShiftReport(payload);
  };

  return (
    <div className="flex h-dvh w-screen bg-white dark:bg-dark-950 text-slate-900 dark:text-slate-100 overflow-hidden font-sans select-none transition-colors pb-20 md:pb-0">
      <Sidebar activeView={view} onNavigate={handleNav} heldCount={heldOrdersCount} />

      <main className="flex-1 relative overflow-hidden flex flex-col">
        <header className="h-20 lg:h-24 border-b border-slate-200 dark:border-white/5 bg-white/80 dark:bg-dark-900/80 backdrop-blur-xl flex items-center justify-between px-4 sm:px-6 lg:px-12 z-20">
          <div className="flex items-center gap-3 sm:gap-6 lg:gap-10">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tighter uppercase dark:text-white text-slate-800">{view}</h1>
          </div>

          <div className="flex items-center gap-3 sm:gap-6 lg:gap-10">
            <button
              onClick={toggleTheme}
              className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-dark-800 border border-slate-200 dark:border-white/5 text-slate-600 dark:text-slate-400 flex items-center justify-center hover:text-emerald-500 transition-all active-press"
            >
              {settings.theme === 'dark' ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 3v1m0 16v1m9-9h1M4 9h1m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>
              )}
            </button>

            <div className="text-right hidden sm:block">
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.4em] mb-1">{settings.name}</p>
              <p className="text-xl font-black text-slate-900 dark:text-white font-mono">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              <p data-testid="smoke-build-marker" data-build-commit={BUILD_COMMIT_SHA} data-build-date={BUILD_DATE} className="text-[9px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest mt-1">
                Build {BUILD_COMMIT_SHA} • {new Date(BUILD_DATE).toLocaleDateString()}
              </p>
            </div>

            {currentUser ? (
              <>
                <button onClick={() => requestLogin(false, true)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Profile</button>
                <button onClick={handleLogout} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Logout</button>
              </>
            ) : (
              <button onClick={() => requestLogin(false)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Login</button>
            )}
            <div className="w-14 h-14 rounded-3xl bg-emerald-500 border border-white/10 flex items-center justify-center font-black text-dark-950 text-xl shadow-xl active-press">
              {(currentUser?.fullName || 'G').slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-hidden relative">
          {view === 'pos' && (
            <POSView
              menu={menu}
              setMenu={setMenu}
              settings={settings}
              resumeOrder={resumeTableOrder}
              onResumeOrderConsumed={() => setResumeTableOrder(null)}
              onUpdateHeldCount={() => refreshHeldOrdersCount(currentUser)}
              currentUserId={currentUser?.id}
              currentUserName={currentUser?.fullName}
              currentUserRole={currentUser?.role}
              onRequireLogin={(reason) => requestLogin(reason === 'start_shift')}
              onOperatorSwitchRequest={() => requestLogin(false)}
              onEndShiftRequest={handleLogout}
              currentSessionId={activeSession?.id}
              boundRegisterId={deviceBinding?.registerId}
              boundDeviceId={deviceBinding?.deviceId}
              openingFloatPolicy={deviceBinding?.openingFloatPolicy}
              onShiftEndedLock={() => {
                setLockReason('shift_end');
                setTerminalLocked(true);
                requestLogin(false);
              }}
            />
          )}
          {view === 'tables' && (
            <TablesView
              settings={settings}
              currentUserId={currentUser?.id}
              currentUserRole={currentUser?.role}
              onEditInTerminal={(order) => {
                setResumeTableOrder(order);
                setView('pos');
              }}
              onUpdateHeldCount={() => refreshHeldOrdersCount(currentUser)}
            />
          )}
          {view === 'history' && <HistoryView settings={settings} currentUserId={currentUser?.id} currentUserRole={currentUser?.role} />}
          {view === 'inventory' && <InventoryView menu={menu} onUpdate={setMenu} settings={settings} />}
          {view === 'manager' && <ManagerView menu={menu} settings={settings} />}
          {view === 'settings' && <SettingsView settings={settings} onUpdate={setSettings} />}
        </div>
      </main>

      {!deviceBinding && authReady && (
        <RegisterSetupOverlay
          onComplete={(binding) => {
            setDeviceBinding(binding);
            setLockReason('manual');
            setTerminalLocked(true);
            requestLogin(false);
          }}
        />
      )}

      {deviceBinding && terminalLocked && !showLoginOverlay && (
        <TerminalLockOverlay
          reason={lockReason}
          onUnlock={() => requestLogin(false)}
        />
      )}

      {pendingShiftReport && (
        <ShiftReportModal
          payload={pendingShiftReport}
          currency={settings.currency}
          onClose={() => setPendingShiftReport(null)}
          onConfirmEndShift={() => completeShiftLogout(pendingShiftReport)}
        />
      )}

      {authReady && showLoginOverlay && (
        <StaffBoard
          members={staffPresence}
          currentUserId={currentUser?.id}
          requireManager={loginRequirement === 'manager'}
          storeSessionActive={storeSessionActive}
          onAuthenticate={handleStaffAuthenticate}
          onLogoutAttempt={handleStaffLogoutAttempt}
          onClose={() => setShowLoginOverlay(false)}
        />
      )}

      {managerGateTargetView && (
        <PinOverlay
          onSuccess={authorizeManagerGate}
          onClose={closeManagerGate}
          pinLength={4}
          onValidate={validateManagerPin}
          title="Security Gate"
          subtitle="Manager Authentication Required"
        />
      )}

    </div>
  );
};

export default App;
