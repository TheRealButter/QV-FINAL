import React, { useState, useEffect } from 'react';
import { Order, MenuItem, StoreSettings, AuthEvent, VoidEvent, ShiftRecord, UserProfile, UserRole, AuditEvent } from '../types';
import * as db from '../db';
import { hashPassword } from '../lib/auth';
import { createStoreSync } from '../lib/storeSync';

interface ManagerViewProps {
  menu: MenuItem[];
  settings: StoreSettings;
}

const ManagerView: React.FC<ManagerViewProps> = ({ menu, settings }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [authEvents, setAuthEvents] = useState<AuthEvent[]>([]);
  const [voidEvents, setVoidEvents] = useState<VoidEvent[]>([]);
  const [shifts, setShifts] = useState<ShiftRecord[]>([]);
  const [reportStatus, setReportStatus] = useState<'idle' | 'done' | 'error'>('idle');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [userForm, setUserForm] = useState({ fullName: '', role: 'waiter' as Exclude<UserRole, 'custom'>, username: '' });
  const [userMessage, setUserMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const loadDashboard = async () => {
      const [allOrders, todayAuth, todayVoids, allShifts, allUsers, allAudit] = await Promise.all([db.getAllOrders(), db.getTodayAuthEvents(), db.getTodayVoidEvents(), db.getAllShifts(), db.getAllUsers(), db.getAllAuditEvents()]);
      setOrders(allOrders);
      setAuthEvents(todayAuth);
      setVoidEvents(todayVoids);
      setShifts(allShifts);
      setUsers(allUsers);
      setAuditEvents(allAudit);
    };

    loadDashboard();

    const refresh = setInterval(loadDashboard, 15000);
    return () => clearInterval(refresh);
  }, []);

  const completed = orders.filter(o => o.status === 'completed');
  const revenue = completed.reduce((s, o) => s + o.total, 0);
  const avgTicket = revenue / (completed.length || 1);
  const cashTotal = completed.filter(o => o.paymentType === 'cash').reduce((s, o) => s + o.total, 0);
  const cardTotal = completed.filter(o => o.paymentType === 'card').reduce((s, o) => s + o.total, 0);

  const totalVoidCount = voidEvents.length;
  const totalVoidAmount = voidEvents.reduce((sum, event) => sum + event.impactAmount, 0);
  const voidRatio = revenue > 0 ? (totalVoidAmount / revenue) * 100 : 0;
  const discrepancyFlags = voidEvents.filter((event) => event.impactAmount >= 20);
  const voidedTables = voidEvents.filter(event => event.scope === 'table').length;
  const voidedItems = voidEvents.reduce((sum, event) => sum + (event.scope === 'item' ? event.qty || 1 : 0), 0);
  const reasonSummary = Object.entries(voidEvents.reduce<Record<string, { count: number; amount: number }>>((acc, event) => {
    const key = event.reasonCode || event.reason;
    if (!acc[key]) {
      acc[key] = { count: 0, amount: 0 };
    }
    acc[key].count += 1;
    acc[key].amount += event.impactAmount;
    return acc;
  }, {})).sort((a, b) => b[1].count - a[1].count);

  const closedShifts = shifts.filter((shift) => shift.status === 'closed' || shift.status === 'locked');
  const openShifts = shifts.filter((shift) => shift.status === 'open');
  const totalOverShort = closedShifts.reduce((sum, shift) => sum + (shift.overShortAmount || 0), 0);
  const avgOverShort = totalOverShort / (closedShifts.length || 1);

  const soldMap: Record<string, number> = {};
  completed.forEach(o => {
    o.items.forEach(i => {
      soldMap[i.name] = (soldMap[i.name] || 0) + i.qty;
    });
  });
  const bestSellers = Object.entries(soldMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topQty = bestSellers[0]?.[1] || 1;
  const activeUsers = users.filter((user) => user.status !== 'deleted');
  const userActivityByActor = auditEvents.reduce<Record<string, number>>((acc, event) => {
    acc[event.actorUserId] = (acc[event.actorUserId] || 0) + 1;
    return acc;
  }, {});

  const roleOptions: Exclude<UserRole, 'custom'>[] = ['manager', 'cashier', 'waiter', 'bartender', 'barista'];


  const notifyStaffBoardRefresh = () => {
    window.dispatchEvent(new CustomEvent('staff-users-updated'));
    const sync = createStoreSync('main-store');
    sync.emit('USER_LOGIN', { source: 'manager-user-directory-update' });
    sync.close();
  };

  const handleCreateUser = async () => {
    const fullName = userForm.fullName.trim();
    const username = userForm.username.trim().toLowerCase();
    if (!fullName || !userForm.role || !username) {
      setUserMessage({ type: 'error', text: 'Name, role and username are required.' });
      return;
    }

    if (users.some((user) => user.username.toLowerCase() === username && user.status !== 'deleted')) {
      setUserMessage({ type: 'error', text: 'Username already exists. Use a unique username.' });
      return;
    }

    const now = Date.now();
    const nextUser: UserProfile = {
      id: `USR-${now}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      fullName,
      username,
      role: userForm.role,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      passwordHash: await hashPassword('0000'),
      pinHash: await hashPassword('0000'),
      failedLoginAttempts: 0
    };

    await db.saveUser(nextUser);
    setUsers((prev) => [nextUser, ...prev]);
    setUserForm({ fullName: '', role: 'waiter', username: '' });
    setUserMessage({ type: 'success', text: 'User created with default PIN 0000.' });
    notifyStaffBoardRefresh();
  };



  const resetPassword = async (user: UserProfile) => {
    const input = window.prompt(`Set a new password for ${user.fullName}`);
    if (!input || input.trim().length < 4) return;
    const nextUser: UserProfile = {
      ...user,
      passwordHash: await hashPassword(input.trim()),
      failedLoginAttempts: 0,
      lockoutUntil: undefined,
      updatedAt: Date.now()
    };
    await db.saveUser(nextUser);
    setUsers((prev) => prev.map((candidate) => candidate.id === user.id ? nextUser : candidate));
  };

  const editUser = async (user: UserProfile) => {
    const fullName = window.prompt('Edit full name', user.fullName)?.trim();
    if (!fullName) return;

    const roleInput = window.prompt('Edit role (manager, cashier, waiter, bartender, barista)', user.role)?.trim().toLowerCase();
    const allowedRoles: Exclude<UserRole, 'custom'>[] = ['manager', 'cashier', 'waiter', 'bartender', 'barista'];
    if (!roleInput || !allowedRoles.includes(roleInput as Exclude<UserRole, 'custom'>)) {
      window.alert('Invalid role.');
      return;
    }

    const pinInput = window.prompt('Set PIN (4-6 digits). Leave blank to keep existing PIN.', '');
    if (pinInput !== null && pinInput.trim().length > 0 && !/^\d{4,6}$/.test(pinInput.trim())) {
      window.alert('PIN must be 4 to 6 digits.');
      return;
    }

    const nextUser: UserProfile = {
      ...user,
      fullName,
      role: roleInput as Exclude<UserRole, 'custom'>,
      customRoleId: undefined,
      pinHash: pinInput && pinInput.trim().length > 0 ? await hashPassword(pinInput.trim()) : user.pinHash,
      updatedAt: Date.now()
    };

    await db.saveUser(nextUser);
    setUsers((prev) => prev.map((candidate) => candidate.id === user.id ? nextUser : candidate));
    setUserMessage({ type: 'success', text: `${nextUser.fullName} updated successfully.` });
    notifyStaffBoardRefresh();
  };

  const softDeleteUser = async (user: UserProfile) => {
    const nextUser: UserProfile = {
      ...user,
      status: 'deleted',
      deletedAt: Date.now(),
      updatedAt: Date.now()
    };
    await db.saveUser(nextUser);
    setUsers((prev) => prev.map((candidate) => candidate.id === user.id ? nextUser : candidate));
    notifyStaffBoardRefresh();
  };

  const downloadShiftReport = () => {
    try {
      const now = new Date();
      const rows = [
        ['Metric', 'Value'],
        ['Shift Date', now.toLocaleDateString()],
        ['Shift Time', now.toLocaleTimeString()],
        ['Completed Sales', completed.length.toString()],
        ['Net Revenue', revenue.toFixed(2)],
        ['Average Ticket', avgTicket.toFixed(2)],
        ['Cash Intake', cashTotal.toFixed(2)],
        ['Card Intake', cardTotal.toFixed(2)],
        ['Total Void Events', totalVoidCount.toString()],
        ['Voided Items', voidedItems.toString()],
        ['Voided Tables', voidedTables.toString()],
        ['Amount Voided', totalVoidAmount.toFixed(2)],
        ['Void Ratio %', voidRatio.toFixed(2)],
        ['Discrepancy Flags (>=20)', discrepancyFlags.length.toString()]
      ];

      rows.push(['', '']);
      rows.push(['Void Reason Summary', '']);
      rows.push(['Reason', 'Count | Amount']);
      reasonSummary.forEach(([reason, stats]) => {
        rows.push([reason, `${stats.count} | ${stats.amount.toFixed(2)}`]);
      });

      rows.push(['', '']);
      rows.push(['Recent Void Events', '']);
      rows.push(['Time', 'Scope | Reason | Item | Qty | Amount']);

      voidEvents.slice(0, 20).forEach((event) => {
        rows.push([
          new Date(event.authorizedAt).toLocaleTimeString(),
          `${event.scope} | ${event.reason} | ${event.itemName || '-'} | ${event.qty || '-'} | ${event.impactAmount.toFixed(2)}`
        ]);
      });

      const csv = rows.map(row => row.map(col => `"${String(col).replaceAll('"', '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `shift-report-${now.toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setReportStatus('done');
      window.setTimeout(() => setReportStatus('idle'), 2500);
    } catch {
      setReportStatus('error');
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto p-4 sm:p-6 lg:p-10 no-scrollbar bg-slate-50 dark:bg-[#080808] space-y-8 lg:space-y-10 transition-colors">
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-end gap-4">
        <div>
          <p className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-[0.4em] mb-2">Performance Center</p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tighter">Business Health</h2>
        </div>
        <div className="flex gap-3">
          <button data-testid="manager-report-download" data-e2e-hook="manager-report-download" onClick={downloadShiftReport} className="px-6 py-3 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all">Download Shift Report</button>
          <button className="px-6 py-3 bg-emerald-500 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white dark:text-black shadow-lg shadow-emerald-500/20 active-press">Finalize Day</button>
        </div>
        {reportStatus === 'done' && <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Shift report downloaded.</p>}
        {reportStatus === 'error' && <p className="text-[10px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400">Unable to download report.</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        {[
          { label: 'Net Revenue', val: `${settings.currency}${revenue.toLocaleString()}`, accent: 'text-slate-900 dark:text-white' },
          { label: 'Completed Sales', val: completed.length, accent: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Avg Sale Value', val: `${settings.currency}${avgTicket.toFixed(0)}`, accent: 'text-blue-600 dark:text-blue-400' },
          { label: 'Total Void Events', val: totalVoidCount, accent: 'text-rose-600 dark:text-rose-400' },
          { label: 'Voided Items', val: voidedItems, accent: 'text-rose-700 dark:text-rose-300' },
          { label: 'Amount Voided', val: `${settings.currency}${totalVoidAmount.toFixed(2)}`, accent: 'text-rose-800 dark:text-rose-200' },
        ].map((card, idx) => (
          <div key={idx} className="bg-white dark:bg-[#0E0E0E] p-6 lg:p-8 rounded-3xl border border-slate-200 dark:border-white/5 space-y-4 shadow-sm dark:shadow-none">
            <p className="text-slate-500 dark:text-slate-600 font-black text-[9px] uppercase tracking-[0.3em]">{card.label}</p>
            <p className={`text-3xl lg:text-4xl font-black font-mono tracking-tighter ${card.accent}`}>{card.val}</p>
            <div className="h-1 bg-slate-200 dark:bg-white/5 rounded-full overflow-hidden">
              <div className="h-full bg-current opacity-20 w-3/4"></div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-[#0E0E0E] p-6 lg:p-8 rounded-3xl border border-slate-200 dark:border-white/5 space-y-5 shadow-sm dark:shadow-none">
        <h3 className="text-lg font-black uppercase tracking-tighter text-slate-900 dark:text-white">Void Intelligence (Today)</h3>
        {voidEvents.length === 0 ? (
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-600">No void activity recorded today.</p>
        ) : (
          <div className="space-y-3">
            {voidEvents.slice(0, 8).map(event => (
              <div key={event.id} className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-white/5 px-4 py-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-600">{event.scope} • {event.reason}</p>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                    {event.itemName || event.tableName || 'Table'} • {new Date(event.authorizedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </p>
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400">
                  {settings.currency}{event.impactAmount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-[#0E0E0E] p-6 lg:p-8 rounded-3xl border border-slate-200 dark:border-white/5 space-y-5 shadow-sm dark:shadow-none">
        <h3 className="text-lg font-black uppercase tracking-tighter text-slate-900 dark:text-white">Void Reasons (Today)</h3>
        {reasonSummary.length === 0 ? (
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-600">No reason trends yet.</p>
        ) : (
          <div className="space-y-3">
            {reasonSummary.slice(0, 6).map(([reason, stats]) => (
              <div key={reason} className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-white/5 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-600">{reason.replaceAll('_', ' ')}</p>
                <p className="text-[10px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400">{stats.count} • {settings.currency}{stats.amount.toFixed(2)}</p>
              </div>
            ))}
          </div>
        )}
      </div>


      <div className="bg-white dark:bg-[#0E0E0E] p-6 lg:p-8 rounded-3xl border border-slate-200 dark:border-white/5 space-y-5 shadow-sm dark:shadow-none">
        <h3 className="text-lg font-black uppercase tracking-tighter text-slate-900 dark:text-white">Shift Integrity</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-slate-200 dark:border-white/5 px-4 py-3">
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-600">Open Shifts</p>
            <p className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">{openShifts.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/5 px-4 py-3">
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-600">Closed Shifts</p>
            <p className="text-2xl font-black font-mono text-slate-900 dark:text-white">{closedShifts.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/5 px-4 py-3">
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-600">Avg Over/Short</p>
            <p className={`text-2xl font-black font-mono ${Math.abs(avgOverShort) > 0.01 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>{settings.currency}{avgOverShort.toFixed(2)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#0E0E0E] p-6 lg:p-8 rounded-3xl border border-slate-200 dark:border-white/5 space-y-5 shadow-sm dark:shadow-none">
        <h3 className="text-lg font-black uppercase tracking-tighter text-slate-900 dark:text-white">Manager Auth Log (Today)</h3>
        {authEvents.length === 0 ? (
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-600">No auth events recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {authEvents.slice(0, 8).map(event => (
              <div key={event.id} className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-white/5 px-4 py-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-600">{event.action.replaceAll('_', ' ')}</p>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500">{new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
                </div>
                <span className={`text-[10px] font-black uppercase tracking-widest ${event.success ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{event.success ? 'Success' : event.lockoutApplied ? 'Locked' : 'Failed'}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <div className="bg-white dark:bg-[#0E0E0E] p-6 lg:p-10 rounded-[2rem] lg:rounded-[2.5rem] border border-slate-200 dark:border-white/5 space-y-8 shadow-sm dark:shadow-none">
          <h3 className="text-lg lg:text-xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">Best Selling Products</h3>
          <div className="space-y-5">
            {bestSellers.length === 0 ? (
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-600">No completed sales yet.</p>
            ) : (
              bestSellers.map(([name, qty], idx) => (
                <div key={name} className="flex items-center gap-5">
                  <span className="w-8 text-[10px] font-black text-slate-400 dark:text-slate-700 font-mono">0{idx + 1}</span>
                  <div className="flex-1">
                    <div className="flex justify-between mb-2">
                      <span className="font-bold text-sm uppercase text-slate-700 dark:text-slate-300">{name}</span>
                      <span className="font-black text-slate-900 dark:text-white font-mono">{qty} sold</span>
                    </div>
                    <div className="h-2 bg-slate-200 dark:bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(qty / topQty) * 100}%` }}></div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#0E0E0E] p-6 lg:p-10 rounded-[2rem] lg:rounded-[2.5rem] border border-slate-200 dark:border-white/5 space-y-8 shadow-sm dark:shadow-none">
          <h3 className="text-lg lg:text-xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">Tender Breakdown</h3>
          <div className="flex h-48 gap-4 items-end justify-center">
            <div className="flex flex-col items-center gap-4 flex-1">
              <div className="w-full bg-emerald-500 rounded-t-3xl shadow-lg shadow-emerald-500/20" style={{ height: `${(cashTotal / (revenue || 1)) * 100}%` }}></div>
              <p className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-widest">Cash</p>
              <p className="font-mono font-black text-slate-900 dark:text-white text-sm">{settings.currency}{cashTotal.toFixed(0)}</p>
            </div>
            <div className="flex flex-col items-center gap-4 flex-1">
              <div className="w-full bg-blue-500 rounded-t-3xl shadow-lg shadow-blue-500/20" style={{ height: `${(cardTotal / (revenue || 1)) * 100}%` }}></div>
              <p className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-widest">Card</p>
              <p className="font-mono font-black text-slate-900 dark:text-white text-sm">{settings.currency}{cardTotal.toFixed(0)}</p>
            </div>
          </div>
          <div className="pt-6 border-t border-slate-200 dark:border-white/5 flex justify-between items-center opacity-60">
            <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-600">Store Terminal Integrity • SKU Count {menu.length}</span>
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 lg:gap-8">
        <div className="bg-white dark:bg-[#0E0E0E] p-6 lg:p-8 rounded-[2rem] border border-slate-200 dark:border-white/5 space-y-5 shadow-sm dark:shadow-none">
          <h3 className="text-lg font-black uppercase tracking-tighter text-slate-900 dark:text-white">Add New User</h3>
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Manager setup requires Name + Position before credentials.</p>
          <div className="grid grid-cols-1 gap-3">
            <input value={userForm.fullName} onChange={(e) => setUserForm((prev) => ({ ...prev, fullName: e.target.value }))} placeholder="Name" className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none" />
            <select value={userForm.role} onChange={(e) => setUserForm((prev) => ({ ...prev, role: e.target.value as UserRole }))} className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none">
              {roleOptions.map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
            <input value={userForm.username} onChange={(e) => setUserForm((prev) => ({ ...prev, username: e.target.value }))} placeholder="Email/Username" className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none" />
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Default PIN for new user: 0000 (manager can edit per user).</p>
          </div>
          {userMessage && <p className={`text-[10px] font-black uppercase tracking-widest ${userMessage.type === 'success' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{userMessage.text}</p>}
          <button onClick={handleCreateUser} className="px-5 py-3 rounded-2xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest">Create User</button>
        </div>



      <div className="bg-white dark:bg-[#0E0E0E] p-6 lg:p-8 rounded-[2rem] border border-slate-200 dark:border-white/5 space-y-5 shadow-sm dark:shadow-none">
        <h3 className="text-lg font-black uppercase tracking-tighter text-slate-900 dark:text-white">User Directory & Activity</h3>
        <div className="space-y-3">
          {activeUsers.map((user) => (
            <div key={user.id} className="rounded-2xl border border-slate-200 dark:border-white/10 px-4 py-3 flex flex-col md:flex-row md:items-center gap-3 md:gap-6 md:justify-between">
              <div>
                <p className="font-black text-sm text-slate-900 dark:text-white">{user.fullName}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{user.role} • {user.username}</p>
              </div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Activity Logs: {userActivityByActor[user.id] || 0}</p>
              <div className="flex gap-2">
                <button onClick={() => editUser(user)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300">Edit</button>
                <button onClick={() => resetPassword(user)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300">Reset Password</button>
                <button onClick={() => softDeleteUser(user)} className="px-3 py-2 rounded-xl bg-rose-500 text-white text-[10px] font-black uppercase tracking-widest">Soft Delete</button>
              </div>
            </div>
          ))}
          {activeUsers.length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">No active users found.</p>}
        </div>
      </div>
      </div>
    </div>
  );
};

export default ManagerView;
