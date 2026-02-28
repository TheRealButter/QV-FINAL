import React, { useState, useEffect, useMemo } from 'react';
import { Order, StoreSettings, OrderStatus, UserRole } from '../types';
import * as db from '../db';
import Receipt from '../components/Receipt';

interface HistoryViewProps {
  settings: StoreSettings;
  currentUserId?: string;
  currentUserRole?: UserRole;
}

const HistoryView: React.FC<HistoryViewProps> = ({ settings, currentUserId, currentUserRole }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');

  useEffect(() => {
    db.getAllOrders().then(setOrders);
  }, []);

  const visibleOrders = useMemo(() => {
    if (currentUserRole === 'manager') return orders;
    return orders.filter((order) => order.assignedToUserId === currentUserId || order.operatorUserId === currentUserId);
  }, [orders, currentUserId, currentUserRole]);

  const filteredOrders = visibleOrders.filter(o => filter === 'all' || o.status === filter);

  useEffect(() => {
    if (selectedOrder && !filteredOrders.some((order) => order.id === selectedOrder.id)) {
      setSelectedOrder(null);
    }
  }, [filteredOrders, selectedOrder]);

  const stats = {
    total: visibleOrders.filter(o => o.status === 'completed').reduce((s, o) => s + o.total, 0),
    count: visibleOrders.filter(o => o.status === 'completed').length,
  };

  return (
    <div className="flex h-full w-full bg-slate-50 dark:bg-[#080808] transition-colors">
      <div className="w-[480px] border-r border-slate-200 dark:border-white/5 flex flex-col bg-white dark:bg-[#0A0A0A]/50 shadow-sm transition-colors">
        <div className="p-10 space-y-10 bg-white/80 dark:bg-[#0A0A0A]/70 backdrop-blur-xl border-b border-slate-100 dark:border-white/5">
           <div className="flex items-center justify-between">
              <h2 className="text-4xl font-black tracking-tighter uppercase text-slate-900 dark:text-white leading-none">Activity</h2>
              <div className="text-right">
                <p className="text-[11px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest leading-none mb-2">Net Sales</p>
                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono tracking-tighter">R{stats.total.toFixed(0)}</p>
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest mt-1">{stats.count} orders</p>
              </div>
           </div>

           <div className="flex gap-2 p-2 bg-slate-50 dark:bg-white/5 rounded-[1.5rem] border border-slate-200 dark:border-white/10 overflow-x-auto no-scrollbar shadow-inner">
             {['all', 'completed', 'held', 'voided', 'refunded'].map(s => (
               <button
                 key={s}
                 onClick={() => setFilter(s as any)}
                 className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${filter === s ? 'bg-white dark:bg-white text-black shadow-lg' : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
               >
                 {s}
               </button>
             ))}
           </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
           {filteredOrders.length === 0 ? (
             <div className="h-full flex flex-col items-center justify-center opacity-20 text-slate-400 py-20">
               <svg className="w-20 h-20 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
               <p className="text-[12px] font-black uppercase tracking-[0.4em]">No Records Found</p>
             </div>
           ) : (
             filteredOrders.map(order => (
               <button
                 key={order.id}
                 onClick={() => setSelectedOrder(order)}
                 className={`w-full p-8 rounded-[2.5rem] border text-left transition-all active-press ${selectedOrder?.id === order.id ? 'bg-emerald-500/5 dark:bg-[#141414] border-emerald-500/40 shadow-xl' : 'bg-white dark:bg-[#0E0E0E] border-slate-200 dark:border-white/5 hover:border-emerald-500/30 shadow-sm dark:shadow-none'}`}
               >
                 <div className="flex justify-between items-start mb-5">
                   <span className="text-[11px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.4em]">TXN #{order.id.slice(-6)}</span>
                   <div className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                     order.status === 'completed' ? 'text-emerald-600 dark:text-emerald-500 border-emerald-500/20 bg-emerald-500/5' :
                     order.status === 'held' ? 'text-orange-600 dark:text-orange-500 border-orange-500/20 bg-orange-500/5' :
                     order.status === 'voided' ? 'text-rose-700 dark:text-rose-400 border-rose-500/20 bg-rose-500/5' :
                     'text-rose-600 dark:text-rose-500 border-rose-500/20 bg-rose-500/5'
                   }`}>
                     {order.status}
                   </div>
                 </div>

                 <div className="flex items-end justify-between">
                   <div>
                     <p className="text-2xl font-black text-slate-900 dark:text-white font-mono tracking-tighter leading-none">R{order.total.toFixed(2)}</p>
                     <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-2">
                       {new Date(order.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {order.items.length} Items
                     </p>
                     {order.sourceHeldTableId && (
                       <p className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mt-1">Settled from {order.sourceHeldTableId}</p>
                     )}
                   </div>
                   <div className={`p-3 rounded-2xl transition-colors ${selectedOrder?.id === order.id ? 'bg-emerald-500 text-white' : 'bg-slate-50 dark:bg-white/5 text-slate-400'}`}>
                     <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"/></svg>
                   </div>
                 </div>
               </button>
             ))
           )}
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-16 overflow-y-auto no-scrollbar relative">
         {selectedOrder ? (
            <div className="w-full max-w-lg animate-in fade-in zoom-in-95 duration-500">
               <div className="mb-12 flex gap-5">
                 <button className="flex-1 py-5 bg-emerald-500 text-white dark:text-black rounded-3xl font-black text-xs uppercase tracking-widest active-press flex items-center justify-center gap-4 shadow-xl shadow-emerald-500/20 border-b-4 border-emerald-700">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg>
                   Print Receipt
                 </button>
                 <button className="flex-1 py-5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white rounded-3xl font-black text-xs uppercase tracking-widest active-press flex items-center justify-center gap-4 shadow-sm hover:shadow-md transition-all">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/></svg>
                   Digital Share
                 </button>
                 {selectedOrder.status !== 'refunded' && (
                   <button className="flex-1 py-5 bg-rose-500/10 border border-rose-500/20 text-rose-600 rounded-3xl font-black text-xs uppercase tracking-widest active-press transition-colors hover:bg-rose-500 hover:text-white">Refund</button>
                 )}
               </div>
               <div className="shadow-[0_40px_100px_-20px_rgba(0,0,0,0.15)] dark:shadow-[0_40px_100px_-20px_rgba(0,0,0,0.5)] rounded-[3.5rem] overflow-hidden bg-white scale-100 ring-1 ring-slate-100 dark:ring-white/5">
                  <Receipt order={selectedOrder} />
               </div>
            </div>
         ) : (
           <div className="flex flex-col items-center gap-8 opacity-20 text-slate-400">
              <svg className="w-40 h-40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="0.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg>
              <p className="text-[14px] font-black uppercase tracking-[0.6em]">Select Record to View Details</p>
           </div>
         )}
      </div>
    </div>
  );
};

export default HistoryView;
