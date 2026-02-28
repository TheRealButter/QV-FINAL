import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Order, StoreSettings, UserProfile, UserRole } from '../types';
import * as db from '../db';

interface TablesViewProps {
  settings: StoreSettings;
  currentUserId?: string;
  currentUserRole?: UserRole;
  onEditInTerminal: (order: Order) => void;
  onUpdateHeldCount: () => void;
}

const refreshMs = 15000;

const formatAge = (timestamp: number): string => {
  const diff = Math.max(0, Date.now() - timestamp);
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  return hours > 0 ? `${hours}h ${remainingMins}m` : `${remainingMins}m`;
};

const TablesView: React.FC<TablesViewProps> = ({ settings, currentUserId, currentUserRole, onEditInTerminal, onUpdateHeldCount }) => {
  const [tables, setTables] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [usersById, setUsersById] = useState<Record<string, UserProfile>>({});

  const loadTables = useCallback(async () => {
    const [orders, users] = await Promise.all([db.getAllOrders(), db.getAllUsers()]);
    setUsersById(Object.fromEntries(users.map((user) => [user.id, user])));
    const held = orders
      .filter((order) => {
        if (order.status !== 'held') return false;
        if (currentUserRole === 'manager') return true;
        return Boolean(currentUserId) && order.assignedToUserId === currentUserId;
      })
      .sort((a, b) => a.timestamp - b.timestamp);
    setTables(held);
    onUpdateHeldCount();
  }, [currentUserId, currentUserRole, onUpdateHeldCount]);

  useEffect(() => {
    loadTables();
    const intervalId = window.setInterval(loadTables, refreshMs);
    const onFocus = () => loadTables();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadTables]);

  const filteredTables = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return tables;
    return tables.filter(table =>
      table.id.toLowerCase().includes(query) ||
      (table.orderName || 'Open Table').toLowerCase().includes(query)
    );
  }, [search, tables]);

  const metrics = useMemo(() => {
    const openCount = tables.length;
    const openValue = tables.reduce((sum, table) => sum + table.total, 0);
    const oldestTimestamp = tables[0]?.timestamp;
    return {
      openCount,
      openValue,
      oldestAge: oldestTimestamp ? formatAge(oldestTimestamp) : '--'
    };
  }, [tables]);

  const saveRename = async (order: Order) => {
    const nextName = editingName.trim();
    if (!nextName || nextName === order.orderName) {
      setEditingId(null);
      setEditingName('');
      return;
    }

    await db.saveOrder({ ...order, orderName: nextName });
    setTables(prev => prev.map(item => item.id === order.id ? { ...item, orderName: nextName } : item));
    setEditingId(null);
    setEditingName('');
  };

  return (
    <div className="h-full w-full overflow-hidden flex flex-col bg-slate-50 dark:bg-[#080808] p-4 sm:p-6 lg:p-10 space-y-6 lg:space-y-8 transition-colors">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <p className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-[0.4em] mb-2">Service Floor</p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tighter">Open Tables</h2>
          </div>
          <div className="relative w-full lg:w-96 group">
            <svg className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
            <input
              type="text"
              placeholder="Search by table or ticket..."
              className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-2xl pl-14 pr-4 py-3 text-sm font-bold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-700 outline-none focus:border-emerald-500/20 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/5 rounded-2xl p-5">
            <p className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-[0.3em]">Open Tabs</p>
            <p className="text-4xl font-black text-slate-900 dark:text-white mt-2">{metrics.openCount}</p>
          </div>
          <div className="bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/5 rounded-2xl p-5">
            <p className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-[0.3em]">Open Value</p>
            <p className="text-4xl font-black text-emerald-400 mt-2 font-mono">{settings.currency}{metrics.openValue.toFixed(0)}</p>
          </div>
          <div className="bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/5 rounded-2xl p-5">
            <p className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-[0.3em]">Oldest Age</p>
            <p className="text-4xl font-black text-orange-400 mt-2 font-mono">{metrics.oldestAge}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/5 rounded-3xl overflow-hidden flex flex-col shadow-sm dark:shadow-2xl min-h-0">
        <div className="overflow-y-auto flex-1 no-scrollbar">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 dark:bg-black/40 text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 dark:text-slate-600 sticky top-0 z-10 backdrop-blur-xl">
              <tr>
                <th className="px-4 lg:px-8 py-4">Table</th>
                <th className="px-4 lg:px-8 py-4">Age</th>
                <th className="px-4 lg:px-8 py-4">Items</th>
                <th className="px-4 lg:px-8 py-4">Owner</th>
                <th className="px-4 lg:px-8 py-4">Total</th>
                <th className="px-4 lg:px-8 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/5">
              {filteredTables.map(table => (
                <tr key={table.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 lg:px-8 py-5">
                    {editingId === table.id ? (
                      <div className="flex gap-2">
                        <input
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-bold"
                        />
                        <button onClick={() => saveRename(table)} className="px-3 py-2 rounded-xl border border-emerald-500/30 text-emerald-400 text-[10px] font-black uppercase tracking-widest">Save</button>
                      </div>
                    ) : (
                      <div>
                        <p className="font-black text-slate-900 dark:text-white uppercase text-sm lg:text-base">{table.orderName || 'Open Table'}</p>
                        <p className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-widest mt-1">{table.id}</p>
                      </div>
                    )}
                  </td>
                  <td className="px-4 lg:px-8 py-5 text-orange-400 font-black font-mono">{formatAge(table.timestamp)}</td>
                  <td className="px-4 lg:px-8 py-5 text-slate-700 dark:text-slate-300 font-bold">{table.items.reduce((sum, item) => sum + item.qty, 0)}</td>
                  <td className="px-4 lg:px-8 py-5 text-slate-700 dark:text-slate-300 font-bold">
                    {usersById[table.assignedToUserId || '']?.fullName || table.assignedToUserId || '--'}
                  </td>
                  <td className="px-4 lg:px-8 py-5 text-emerald-400 font-black font-mono">{settings.currency}{table.total.toFixed(0)}</td>
                  <td className="px-4 lg:px-8 py-5">
                    <div className="flex items-center justify-end gap-2">
                      {editingId !== table.id && (
                        <button
                          onClick={() => {
                            setEditingId(table.id);
                            setEditingName(table.orderName || 'Open Table');
                          }}
                          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300"
                        >
                          Rename
                        </button>
                      )}
                      <button onClick={() => onEditInTerminal(table)} className="px-3 py-2 rounded-xl bg-emerald-500 text-black text-[10px] font-black uppercase tracking-widest">
                        Edit in Terminal
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredTables.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center">
                    <p className="text-slate-500 dark:text-slate-600 text-xs font-black uppercase tracking-[0.3em]">No open tables match your search.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 lg:px-8 py-4 border-t border-slate-200 dark:border-white/5 bg-slate-100 dark:bg-black/40 flex flex-col sm:flex-row gap-3 sm:justify-between sm:items-center">
          <p className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-widest">Auto-refresh every 15s + on window focus</p>
          <button onClick={loadTables} className="text-emerald-500 text-[10px] font-black uppercase tracking-widest hover:underline">Refresh Now</button>
        </div>
      </div>
    </div>
  );
};

export default TablesView;
