import React, { useState, useCallback, useEffect } from 'react';
import { MenuItem, CartItem, Order, StoreSettings, Variant, Addon, VoidEvent, ShiftRecord, UserRole, UserProfile, Register } from '../types';
import MenuGrid from '../components/MenuGrid';
import OrderPanel from '../components/OrderPanel';
import ItemConfigModal from '../components/ItemConfigModal';
import HeldOrdersModal from '../components/HeldOrdersModal';
import CheckoutSuccess from '../components/CheckoutSuccess';
import PinOverlay from '../components/PinOverlay';
import * as db from '../db';
import { enforceSingleShift, OpeningFloatPolicy } from '../lib/registerService';
import { applyCheckoutStockAdjustments } from '../lib/inventory';
import { validatePin } from '../services/StaffService';

interface POSViewProps {
  menu: MenuItem[];
  setMenu: (menu: MenuItem[]) => void;
  settings: StoreSettings;
  onUpdateHeldCount: () => void;
  resumeOrder?: Order | null;
  onResumeOrderConsumed?: () => void;
  currentUserId?: string;
  currentUserName?: string;
  currentUserRole?: UserRole;
  onRequireLogin?: (reason: 'start_shift' | 'generic') => void;
  onOperatorSwitchRequest?: () => void;
  onVoidRecorded?: (amount: number) => void;
  currentSessionId?: string;
  boundRegisterId?: string;
  boundDeviceId?: string;
  openingFloatPolicy?: OpeningFloatPolicy;
  onShiftEndedLock?: () => void;
  onEndShiftRequest?: () => void | Promise<void>;
}

interface VoidRequest {
  scope: 'item' | 'table';
  cartId?: string;
  itemName?: string;
  qty?: number;
  impactAmount: number;
}

interface VoidReasonOption {
  label: string;
  code: string;
  requiresNote?: boolean;
}

const VOID_REASON_OPTIONS: VoidReasonOption[] = [
  { label: 'Wrong entry', code: 'WRONG_ENTRY' },
  { label: 'Guest changed mind', code: 'GUEST_CHANGED_MIND' },
  { label: 'Kitchen unavailable', code: 'KITCHEN_UNAVAILABLE' },
  { label: 'Duplicate item', code: 'DUPLICATE_ITEM' },
  { label: 'Pricing correction', code: 'PRICING_CORRECTION', requiresNote: true }
];

const calculateExpectedDrawerBalance = (shift: ShiftRecord): number => {
  return shift.openingFloat + shift.totals.cashSales - shift.cashRefunds - shift.paidOuts;
};

const VoidReasonModal: React.FC<{
  request: VoidRequest;
  onClose: () => void;
  onConfirm: (reason: string, reasonCode?: string) => void;
}> = ({ request, onClose, onConfirm }) => {
  const [reason, setReason] = useState(VOID_REASON_OPTIONS[0].label);
  const [customReason, setCustomReason] = useState('');

  const selectedReason = VOID_REASON_OPTIONS.find(option => option.label === reason);
  const finalReason = reason === 'Other' ? customReason.trim() : reason;
  const isInvalidCustomReason = reason === 'Other' && finalReason.length < 4;
  const isMissingRequiredNote = Boolean(selectedReason?.requiresNote) && customReason.trim().length < 6;
  const finalReasonDetail = selectedReason?.requiresNote
    ? `${selectedReason.label}: ${customReason.trim()}`
    : finalReason;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/10 p-6 sm:p-8 space-y-6 shadow-2xl">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-rose-500 mb-2">Manager Void Authorization</p>
          <h3 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            {request.scope === 'item' ? `Void ${request.itemName || 'item'}` : 'Void entire table'}
          </h3>
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-2">
            Capture a reason before entering manager PIN.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[...VOID_REASON_OPTIONS.map(option => option.label), 'Other'].map(option => (
            <button
              key={option}
              onClick={() => setReason(option)}
              className={`px-4 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest border transition-all ${reason === option ? 'bg-rose-500 text-white border-rose-600' : 'bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'}`}
            >
              {option}
            </button>
          ))}
        </div>

        {(reason === 'Other' || selectedReason?.requiresNote) && (
          <input
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            placeholder={reason === 'Other' ? 'Enter custom reason' : 'Add manager note (min 6 chars)'}
            className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none"
          />
        )}

        {(isInvalidCustomReason || isMissingRequiredNote) && (
          <p className="text-[10px] font-black uppercase tracking-widest text-rose-500">
            {reason === 'Other' ? 'Custom reason must be at least 4 characters.' : 'Manager note must be at least 6 characters.'}
          </p>
        )}

        <div className="flex justify-between items-center">
          <p className="text-[11px] font-black text-slate-500 dark:text-slate-400">Impact: {request.impactAmount.toFixed(2)}</p>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-black uppercase tracking-widest text-slate-500">Cancel</button>
            <button
              onClick={() => onConfirm(finalReasonDetail, selectedReason?.code)}
              disabled={!finalReason || isInvalidCustomReason || isMissingRequiredNote}
              className="px-4 py-2 rounded-xl bg-rose-500 disabled:bg-slate-300 text-white text-xs font-black uppercase tracking-widest"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const POSView: React.FC<POSViewProps> = ({ menu, setMenu, settings, onUpdateHeldCount, resumeOrder, onResumeOrderConsumed, currentUserId, currentUserName, currentUserRole, onRequireLogin, onOperatorSwitchRequest, onVoidRecorded, currentSessionId, boundRegisterId, boundDeviceId, openingFloatPolicy = 'required', onShiftEndedLock, onEndShiftRequest }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [configItem, setConfigItem] = useState<MenuItem | null>(null);
  const [isHeldModalOpen, setIsHeldModalOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [activeTableId, setActiveTableId] = useState<string | null>(null);
  const [activeTableName, setActiveTableName] = useState<string>('');
  const [activeVoidedItemsCount, setActiveVoidedItemsCount] = useState(0);
  const [showManagerPin, setShowManagerPin] = useState(false);
  const [pendingManagerAction, setPendingManagerAction] = useState<(() => Promise<void> | void) | null>(null);
  const [pendingVoidRequest, setPendingVoidRequest] = useState<VoidRequest | null>(null);
  const [pendingVoidReason, setPendingVoidReason] = useState('');
  const [pendingVoidReasonCode, setPendingVoidReasonCode] = useState<string | undefined>(undefined);
  const [showVoidReasonModal, setShowVoidReasonModal] = useState(false);
  const [activeShift, setActiveShift] = useState<ShiftRecord | null>(null);
  const [openingFloatInput, setOpeningFloatInput] = useState('0');
  const [countedCashInput, setCountedCashInput] = useState('0');
  const [showShiftStartModal, setShowShiftStartModal] = useState(false);
  const [showShiftEndModal, setShowShiftEndModal] = useState(false);
  const [handoverToUserId, setHandoverToUserId] = useState('');
  const [shiftCloseNotes, setShiftCloseNotes] = useState('');
  const [staffUsers, setStaffUsers] = useState<UserProfile[]>([]);
  const [registers, setRegisters] = useState<Register[]>([]);
  const [selectedRegisterId, setSelectedRegisterId] = useState(boundRegisterId || '');

  const canProcessSales = Boolean(activeShift && activeShift.status === 'open');
  const supervisorManagerId = currentUserRole === 'manager' ? currentUserId : 'manager_pin_authorized';

  useEffect(() => {
    const loadContextData = async () => {
      const users = await db.getAllUsers();
      setStaffUsers(users.filter((user) => user.status === 'active'));

      const existingRegisters = await db.getAllRegisters();
      if (!existingRegisters.length) {
        const now = Date.now();
        const defaultRegister: Register = {
          id: 'REG-1',
          name: 'Main Register',
          locationId: 'LOC-1',
          isActive: true,
          createdAt: now,
          updatedAt: now
        };
        await db.saveRegister(defaultRegister);
        setRegisters([defaultRegister]);
        setSelectedRegisterId(defaultRegister.id);
        return;
      }

      const activeRegisters = existingRegisters.filter((register) => register.isActive && (!boundRegisterId || register.id === boundRegisterId));
      setRegisters(activeRegisters);
      if (!selectedRegisterId || !activeRegisters.some((register) => register.id === selectedRegisterId)) {
        setSelectedRegisterId(activeRegisters[0]?.id || '');
      }
    };

    loadContextData();
  }, [boundRegisterId]);

  useEffect(() => {
    if (!resumeOrder || !canProcessSales) return;

    const canAccessTable = currentUserRole === 'manager' || (Boolean(currentUserId) && resumeOrder.assignedToUserId === currentUserId);
    if (!canAccessTable) {
      onResumeOrderConsumed?.();
      return;
    }

    setCart(resumeOrder.items);
    setActiveTableId(resumeOrder.id);
    setActiveTableName(resumeOrder.orderName || 'Open Table');
    setActiveVoidedItemsCount(resumeOrder.voidedItemsCount || 0);
    onResumeOrderConsumed?.();
  }, [resumeOrder, onResumeOrderConsumed, canProcessSales, currentUserId, currentUserRole]);


  useEffect(() => {
    const loadActiveShift = async () => {
      if (!currentUserId) {
        setActiveShift(null);
        return;
      }
      const shifts = await db.getAllShifts();
      const openShift = shifts.find((shift) => shift.status === 'open' && shift.userId === currentUserId);
      setActiveShift(openShift || null);
    };

    loadActiveShift();
  }, [currentUserId]);


  const startShift = async () => {
    if (!currentUserId) {
      setShowShiftStartModal(false);
      onRequireLogin?.('start_shift');
      return;
    }

    if (!selectedRegisterId) return;

    const openingFloat = Number(openingFloatInput || 0);
    if (openingFloatPolicy === 'required' && openingFloat <= 0) return;

    const singleShiftCheck = await enforceSingleShift(selectedRegisterId, currentUserId);
    if (!singleShiftCheck.ok) {
      alert(singleShiftCheck.error);
      return;
    }
    const shift: ShiftRecord = {
      id: `SHIFT-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      userId: currentUserId,
      registerId: selectedRegisterId,
      deviceId: boundDeviceId || 'web-terminal',
      startedAt: Date.now(),
      openingFloat: Number.isFinite(openingFloat) ? openingFloat : 0,
      cashRefunds: 0,
      paidOuts: 0,
      status: 'open',
      totals: {
        totalSales: 0,
        cashSales: 0,
        cardSales: 0,
        mobilePaySales: 0,
        tips: 0,
        voids: 0,
        refunds: 0,
        discounts: 0,
        netTotal: 0,
        expectedDrawerBalance: Number.isFinite(openingFloat) ? openingFloat : 0
      }
    };

    await db.saveShift(shift);
    await db.saveAuditEvent({
      id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      actorUserId: currentUserId,
      action: 'shift_opened',
      targetType: 'shift',
      targetId: shift.id,
      timestamp: Date.now(),
      afterValue: { openingFloat: shift.openingFloat },
      sessionId: currentSessionId,
      metadata: { supervisorManagerId, registerId: selectedRegisterId }
    });
    setActiveShift(shift);
    setShowShiftStartModal(false);
  };

  const closeShift = async () => {
    if (!activeShift) return;
    const actualDrawerCount = Number(countedCashInput || 0);
    const expectedDrawerBalance = calculateExpectedDrawerBalance(activeShift);
    const nextShift: ShiftRecord = {
      ...activeShift,
      endedAt: Date.now(),
      actualDrawerCount,
      overShortAmount: actualDrawerCount - expectedDrawerBalance,
      status: 'closed',
      notes: shiftCloseNotes.trim() || undefined,
      handoverToUserId: handoverToUserId || undefined,
      handoverAt: handoverToUserId ? Date.now() : undefined,
      totals: {
        ...activeShift.totals,
        expectedDrawerBalance
      }
    };
    await db.saveShift(nextShift);
    await db.saveAuditEvent({
      id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      actorUserId: currentUserId,
      action: 'shift_closed',
      targetType: 'shift',
      targetId: nextShift.id,
      timestamp: Date.now(),
      beforeValue: { status: activeShift.status },
      afterValue: { status: nextShift.status, overShortAmount: nextShift.overShortAmount },
      sessionId: currentSessionId,
      metadata: { supervisorManagerId, handoverToUserId: handoverToUserId || undefined, registerId: activeShift.registerId }
    });
    setActiveShift(null);
    setCart([]);
    setActiveTableId(null);
    setActiveTableName('');
    setActiveVoidedItemsCount(0);
    setShiftCloseNotes('');
    setHandoverToUserId('');
    setShowShiftEndModal(false);
    if (handoverToUserId) onOperatorSwitchRequest?.();
    onShiftEndedLock?.();
  };
  const triggerSuccessSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(1320, audioCtx.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.3);
    } catch {
      // noop
    }
  };

  const addToCart = useCallback((item: MenuItem) => {
    if (!canProcessSales) return;
    if (item.variants?.length || item.addons?.length) {
      setConfigItem(item);
    } else {
      finalizeAdd(item);
    }
  }, [canProcessSales]);

  const finalizeAdd = (item: MenuItem, variant?: Variant, addons: Addon[] = [], notes: string = '') => {
    const unitPrice = (variant?.price || 0) + addons.reduce((s, a) => s + a.price, 0) + item.basePrice;

    setCart(prev => {
      const existing = prev.find(i =>
        i.id === item.id &&
        i.selectedVariant?.id === variant?.id &&
        JSON.stringify(i.selectedAddons.map(a => a.id).sort()) === JSON.stringify(addons.map(a => a.id).sort()) &&
        i.notes === notes
      );

      if (existing) {
        return prev.map(i => i.cartId === existing.cartId ? { ...i, qty: i.qty + 1 } : i);
      }

      const newItem: CartItem = {
        ...item,
        cartId: Math.random().toString(36).substring(7),
        selectedVariant: variant,
        selectedAddons: addons,
        notes,
        qty: 1,
        finalUnitPrice: unitPrice
      };
      return [...prev, newItem];
    });

    setConfigItem(null);
    if (window.navigator.vibrate) window.navigator.vibrate(15);
  };

  const updateQty = useCallback((cartId: string, delta: number) => {
    setCart(prev => prev.map(i => {
      if (i.cartId === cartId) {
        return { ...i, qty: Math.max(0, i.qty + delta) };
      }
      return i;
    }).filter(i => i.qty > 0));
  }, []);

  const logVoidEvent = async (request: VoidRequest, reason: string, reasonCode?: string) => {
    const event: VoidEvent = {
      id: `VOID-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      orderId: activeTableId || undefined,
      tableName: activeTableName || undefined,
      scope: request.scope,
      reason,
      reasonCode,
      itemName: request.itemName,
      qty: request.qty,
      impactAmount: request.impactAmount,
      authorizedAt: Date.now()
    };
    await db.saveVoidEvent(event);
    onVoidRecorded?.(request.impactAmount);

    if (activeShift) {
      const updatedShift: ShiftRecord = {
        ...activeShift,
        totals: {
          ...activeShift.totals,
          voids: activeShift.totals.voids + request.impactAmount
        }
      };
      await db.saveShift(updatedShift);
      setActiveShift(updatedShift);
    }

    await db.saveAuditEvent({
      id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      actorUserId: currentUserId || 'unknown',
      action: 'void_authorized',
      targetType: 'order',
      targetId: activeTableId || undefined,
      timestamp: Date.now(),
      shiftId: activeShift?.id,
      sessionId: currentSessionId,
      metadata: { reason, reasonCode, scope: request.scope, impactAmount: request.impactAmount, supervisorManagerId }
    });
  };

  const requestManagerAuthorization = (request: VoidRequest, action: () => Promise<void> | void) => {
    setPendingVoidRequest(request);
    setPendingVoidReason('');
    setPendingVoidReasonCode(undefined);
    setPendingManagerAction(() => action);
    setShowVoidReasonModal(true);
  };

  const requiresManagerPinForVoid = (_request: VoidRequest): boolean => true;

  const validateManagerOverridePin = async (pin: string): Promise<boolean> => {
    const users = await db.getAllUsers();
    const activeManagers = users.filter((user) => user.role === 'manager' && user.status === 'active');
    for (const manager of activeManagers) {
      if (await validatePin(manager, pin)) return true;
    }
    return false;
  };

  const closeActiveTableRecord = async () => {
    if (!activeTableId) return;
    const orders = await db.getAllOrders();
    const table = orders.find(o => o.id === activeTableId && o.status === 'held');
    if (table) {
      await db.deleteOrder(table.id);
    }
    setActiveTableId(null);
    setActiveTableName('');
    setActiveVoidedItemsCount(0);
  };

  const handleCheckout = async (order: Order) => {
    if (!activeShift) return;

    await db.saveOrder({
      ...order,
      status: 'completed',
      voidedItemsCount: activeVoidedItemsCount,
      shiftId: activeShift.id,
      operatorUserId: activeShift.userId,
      assignedToUserId: activeShift.userId
    });

    const paymentType = order.paymentType || 'cash';
    const nextTotals = {
      ...activeShift.totals,
      totalSales: activeShift.totals.totalSales + order.total,
      cashSales: activeShift.totals.cashSales + (paymentType === 'cash' ? order.total : 0),
      cardSales: activeShift.totals.cardSales + (paymentType === 'card' ? order.total : 0),
      mobilePaySales: activeShift.totals.mobilePaySales + (paymentType === 'eft' ? order.total : 0),
      tips: activeShift.totals.tips + order.tip,
      discounts: activeShift.totals.discounts + order.discount,
      netTotal: activeShift.totals.netTotal + order.total - order.tip
    };

    const updatedShift: ShiftRecord = {
      ...activeShift,
      totals: {
        ...nextTotals,
        expectedDrawerBalance: activeShift.openingFloat + nextTotals.cashSales - activeShift.cashRefunds - activeShift.paidOuts
      }
    };

    await db.saveShift(updatedShift);
    setActiveShift(updatedShift);

    const newMenu = applyCheckoutStockAdjustments(menu, order.items);
    setMenu(newMenu);
    await db.saveMenu(newMenu);

    await closeActiveTableRecord();

    triggerSuccessSound();
    setCompletedOrder({ ...order, sourceHeldTableId: activeTableId || undefined, orderName: activeTableName || order.orderName });
    setCart([]);
    onUpdateHeldCount();
  };

  const handleManagerVoidItem = (cartId: string) => {
    if (!canProcessSales) return;

    const targetItem = cart.find(i => i.cartId === cartId);
    if (!targetItem) return;

    const applyVoid = async () => {
      setCart(prev => prev.map(i => (i.cartId === cartId ? { ...i, qty: Math.max(0, i.qty - 1) } : i)).filter(i => i.qty > 0));
      setActiveVoidedItemsCount(prev => prev + 1);
    };

    requestManagerAuthorization(
      {
        scope: 'item',
        cartId,
        itemName: targetItem.name,
        qty: 1,
        impactAmount: targetItem.finalUnitPrice
      },
      applyVoid
    );
  };

  const handleManagerVoidTable = () => {
    if (!canProcessSales) return;
    if (!activeTableId) return;
    if (cart.length === 0) return;

    const tableImpact = cart.reduce((sum, item) => sum + (item.finalUnitPrice * item.qty), 0);
    const totalItemQty = cart.reduce((sum, item) => sum + item.qty, 0);

    requestManagerAuthorization(
      {
        scope: 'table',
        impactAmount: tableImpact,
        qty: totalItemQty
      },
      async () => {
        const orders = await db.getAllOrders();
        const table = orders.find(o => o.id === activeTableId && o.status === 'held');
        if (table) {
          await db.saveOrder({
            ...table,
            status: 'cancelled',
            voidedTable: true,
            voidedAt: Date.now(),
            voidedItemsCount: activeVoidedItemsCount + totalItemQty
          });
        }
        setCart([]);
        setActiveTableId(null);
        setActiveTableName('');
        setActiveVoidedItemsCount(0);
        onUpdateHeldCount();
      }
    );
  };

  const handleHold = async (tableName: string) => {
    if (!canProcessSales || cart.length === 0) return;
    const subtotal = cart.reduce((s, i) => s + (i.finalUnitPrice * i.qty), 0);
    const tableId = activeTableId || `TABLE-${Math.random().toString(36).substring(7).toUpperCase()}`;

    const order: Order = {
      id: tableId,
      items: [...cart],
      subtotal,
      discount: 0,
      tip: 0,
      total: subtotal,
      status: 'held',
      timestamp: Date.now(),
      splitCount: 1,
      orderName: tableName || activeTableName || 'Open Table',
      voidedItemsCount: activeVoidedItemsCount,
      assignedToUserId: currentUserId
    };

    await db.saveOrder(order);
    setActiveTableId(tableId);
    setActiveTableName(order.orderName || 'Open Table');
    setCart([]);
    onUpdateHeldCount();
  };

  const handleResume = (order: Order) => {
    setCart(order.items);
    setActiveTableId(order.id);
    setActiveTableName(order.orderName || 'Open Table');
    setActiveVoidedItemsCount(order.voidedItemsCount || 0);
    setIsHeldModalOpen(false);
    onUpdateHeldCount();
  };

  const handleRenameTable = async (orderId: string, tableName: string) => {
    const orders = await db.getAllOrders();
    const target = orders.find(o => o.id === orderId);
    if (!target) return;
    await db.saveOrder({ ...target, orderName: tableName });
    if (activeTableId === orderId) setActiveTableName(tableName);
  };

  const handleOpenHeld = () => {
    if (!canProcessSales) return;
    setIsHeldModalOpen(true);
  };

  const handleClearCart = () => {
    if (!canProcessSales) return;
    setCart([]);
  };

  const handleCheckoutGuard = async (order: Order) => {
    if (!canProcessSales) return;
    await handleCheckout(order);
  };

  return (
    <div className="flex h-full w-full flex-col xl:flex-row">
      <div className="flex-1 overflow-hidden flex flex-col bg-slate-50 dark:bg-[#050505]">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#080808] flex flex-wrap items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${canProcessSales ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'}`}>
            Shift {canProcessSales ? 'Open' : 'Closed'}
          </span>
          {activeShift && (
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Register {activeShift.registerId} • Cash Sales {settings.currency}{activeShift.totals.cashSales.toFixed(2)} • Expected Drawer {settings.currency}{calculateExpectedDrawerBalance(activeShift).toFixed(2)}
            </span>
          )}
          <div className="ml-auto flex items-center gap-2">
            {!canProcessSales ? (
              <button onClick={() => setShowShiftStartModal(true)} className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest">Start Shift</button>
            ) : (
              <button onClick={() => { if (onEndShiftRequest) { void onEndShiftRequest(); return; } setShowShiftEndModal(true); }} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-black uppercase tracking-widest">End Shift</button>
            )}
          </div>
        </div>
        <MenuGrid menu={menu} onAdd={addToCart} currency={settings.currency} />
      </div>

      <div className="w-full xl:w-[420px] h-[42vh] xl:h-full bg-white dark:bg-[#0A0A0A] border-t xl:border-t-0 xl:border-l border-slate-200 dark:border-white/5 flex flex-col z-10 shadow-2xl">
        <OrderPanel
          items={cart}
          onUpdateQty={updateQty}
          onRequestVoidItem={handleManagerVoidItem}
          onRequestVoidTable={handleManagerVoidTable}
          onClear={handleClearCart}
          onHold={handleHold}
          onCheckout={handleCheckoutGuard}
          onOpenHeld={handleOpenHeld}
          settings={settings}
          isActiveTable={Boolean(activeTableId)}
        />
        {activeTableId && (
          <div className="px-4 py-2 border-t border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-500">
            Editing {activeTableName || 'Open Table'}
          </div>
        )}
        {!canProcessSales && (
          <div className="px-4 py-2 border-t border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400">Start a shift to process sales and holds.</div>
        )}
      </div>

      {configItem && (
        <ItemConfigModal
          item={configItem}
          onClose={() => setConfigItem(null)}
          onConfirm={finalizeAdd}
          currency={settings.currency}
        />
      )}

      {isHeldModalOpen && (
        <HeldOrdersModal
          onClose={() => setIsHeldModalOpen(false)}
          onResume={handleResume}
          onRename={handleRenameTable}
          currency={settings.currency}
          currentUserId={currentUserId}
          currentUserRole={currentUserRole}
        />
      )}


      {showShiftStartModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/10 p-6 space-y-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Open Shift</p>
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 px-4 py-3 bg-slate-50 dark:bg-white/5">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Operator</p>
              <p className="text-sm font-black text-slate-900 dark:text-white">{currentUserName || 'Unknown User'}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{currentUserRole || 'unknown'} • {new Date().toLocaleString()}</p>
            </div>
            <select
              value={selectedRegisterId}
              disabled={Boolean(boundRegisterId)}
              onChange={(e) => setSelectedRegisterId(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none disabled:opacity-70"
            >
              {registers.map((register) => <option key={register.id} value={register.id}>{register.name}</option>)}
            </select>
            {boundRegisterId && (
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">This terminal is bound to register {boundRegisterId}.</p>
            )}
            <input
              value={openingFloatInput}
              onChange={(e) => setOpeningFloatInput(e.target.value.replace(/[^0-9.]/g, ''))}
              placeholder="Opening float"
              className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowShiftStartModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-black uppercase tracking-widest text-slate-500">Cancel</button>
              <button disabled={!selectedRegisterId || (openingFloatPolicy === 'required' && Number(openingFloatInput || 0) <= 0)} onClick={startShift} className="px-4 py-2 rounded-xl bg-emerald-500 disabled:bg-slate-300 text-white text-xs font-black uppercase tracking-widest">Start</button>
            </div>
          </div>
        </div>
      )}

      {showShiftEndModal && activeShift && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/10 p-6 space-y-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Close Shift</p>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Expected drawer: {settings.currency}{calculateExpectedDrawerBalance(activeShift).toFixed(2)}</p>
            <input
              value={countedCashInput}
              onChange={(e) => setCountedCashInput(e.target.value.replace(/[^0-9.]/g, ''))}
              placeholder="Actual counted cash"
              className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none"
            />
            <select value={handoverToUserId} onChange={(e) => setHandoverToUserId(e.target.value)} className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none">
              <option value="">No handover</option>
              {staffUsers.filter((user) => user.id !== currentUserId).map((user) => <option key={user.id} value={user.id}>{user.fullName} ({user.role})</option>)}
            </select>
            <input value={shiftCloseNotes} onChange={(e) => setShiftCloseNotes(e.target.value)} placeholder="Shift close / handover notes" className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowShiftEndModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-black uppercase tracking-widest text-slate-500">Cancel</button>
              <button onClick={closeShift} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-black uppercase tracking-widest">Close Shift</button>
            </div>
          </div>
        </div>
      )}

      {pendingVoidRequest && showVoidReasonModal && (
        <VoidReasonModal
          request={pendingVoidRequest}
          onClose={() => {
            setPendingVoidRequest(null);
            setPendingVoidReason('');
            setPendingVoidReasonCode(undefined);
            setPendingManagerAction(null);
            setShowVoidReasonModal(false);
          }}
          onConfirm={(reason, reasonCode) => {
            setPendingVoidReason(reason);
            setPendingVoidReasonCode(reasonCode);
            setShowVoidReasonModal(false);
            if (pendingVoidRequest && requiresManagerPinForVoid(pendingVoidRequest)) {
              setShowManagerPin(true);
            }
          }}
        />
      )}

      {showManagerPin && (
        <PinOverlay
          onSuccess={async () => {
            setShowManagerPin(false);
            const action = pendingManagerAction;
            const request = pendingVoidRequest;
            const reason = pendingVoidReason;
            const reasonCode = pendingVoidReasonCode;
            setPendingManagerAction(null);
            setPendingVoidRequest(null);
            setPendingVoidReason('');
            setPendingVoidReasonCode(undefined);
            setShowVoidReasonModal(false);
            if (action) await action();
            if (request && reason) await logVoidEvent(request, reason, reasonCode);
          }}
          onClose={() => {
            setShowManagerPin(false);
            setPendingManagerAction(null);
            setPendingVoidRequest(null);
            setPendingVoidReason('');
            setPendingVoidReasonCode(undefined);
            setShowVoidReasonModal(false);
          }}
          expectedPin={settings.managerPin || '0000'}
          pinLength={4}
          onValidate={validateManagerOverridePin}
          title="Authorize Void"
          subtitle="Manager profile PIN required for voids"
        />
      )}

      {completedOrder && (
        <CheckoutSuccess
          order={completedOrder}
          onClose={() => setCompletedOrder(null)}
        />
      )}
    </div>
  );
};

export default POSView;
