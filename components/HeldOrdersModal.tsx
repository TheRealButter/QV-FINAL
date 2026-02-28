import React, { useState, useEffect } from 'react';
import { Order, UserRole } from '../types';
import * as db from '../db';

interface HeldOrdersModalProps {
  onClose: () => void;
  onResume: (order: Order) => void;
  onRename: (orderId: string, tableName: string) => void;
  currency: string;
  currentUserId?: string;
  currentUserRole?: UserRole;
}

const HeldOrdersModal: React.FC<HeldOrdersModalProps> = ({ onClose, onResume, onRename, currency, currentUserId, currentUserRole }) => {
  const [heldOrders, setHeldOrders] = useState<Order[]>([]);
  const [editNames, setEditNames] = useState<Record<string, string>>({});

  useEffect(() => {
    db.getAllOrders().then(orders => {
      const tables = orders
        .filter((o) => {
          if (o.status !== 'held') return false;
          if (currentUserRole === 'manager') return true;
          return Boolean(currentUserId) && o.assignedToUserId === currentUserId;
        })
        .sort((a, b) => a.timestamp - b.timestamp);
      setHeldOrders(tables);
      setEditNames(Object.fromEntries(tables.map(t => [t.id, t.orderName || 'Table'])));
    });
  }, [currentUserId, currentUserRole]);

  const rename = async (order: Order) => {
    const nextName = (editNames[order.id] || '').trim();
    if (!nextName || nextName === order.orderName) return;
    await onRename(order.id, nextName);
    setHeldOrders(prev => prev.map(o => o.id === order.id ? { ...o, orderName: nextName } : o));
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#050505]/95 backdrop-blur-xl flex items-center justify-center p-6">
      <div className="w-full max-w-3xl bg-[#0E0E0E] border border-white/5 rounded-[3.5rem] overflow-hidden flex flex-col shadow-2xl max-h-[85vh]">
        <div className="p-12 pb-8 border-b border-white/5 flex items-center justify-between">
          <div>
            <h2 className="text-4xl font-black text-white tracking-tighter uppercase">Open Tables</h2>
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] mt-2">Rename and resume only · tables close on settlement</p>
          </div>
          <button onClick={onClose} className="w-12 h-12 flex items-center justify-center bg-white/5 rounded-2xl text-slate-500 hover:text-white transition-all">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="px-8 pt-6">
          <div className="px-5 py-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
            Waiter policy: additions only while table is active. Voids/removals require manager authorization.
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-4 no-scrollbar">
          {heldOrders.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center opacity-10 text-slate-500">
              <svg className="w-20 h-20 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              <p className="text-xs font-black uppercase tracking-widest">No open tables</p>
            </div>
          ) : (
            heldOrders.map(order => (
              <div key={order.id} className="w-full p-6 bg-white/5 border border-white/5 rounded-[2rem] space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <input
                    value={editNames[order.id] || ''}
                    onChange={(e) => setEditNames(prev => ({ ...prev, [order.id]: e.target.value }))}
                    className="flex-1 bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white font-bold"
                  />
                  <button onClick={() => rename(order)} className="px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border border-emerald-500/30 text-emerald-400">Rename</button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{order.id}</p>
                    <p className="text-sm font-black text-white mt-1">{order.items.length} items • Held {new Date(order.timestamp).toLocaleTimeString()}</p>
                  </div>
                  <p className="text-2xl font-black text-emerald-400 font-mono tracking-tighter">{currency}{order.total.toFixed(0)}</p>
                </div>

                <div className="flex justify-end gap-2">
                  <button onClick={() => onResume(order)} className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-[10px] font-black uppercase tracking-widest">Resume</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default HeldOrdersModal;
