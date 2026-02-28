import React, { useState } from 'react';
import { CartItem, Order, StoreSettings } from '../types';

interface OrderPanelProps {
  items: CartItem[];
  onUpdateQty: (cartId: string, delta: number) => void;
  onClear: () => void;
  onHold: (tableName: string) => void;
  onCheckout: (order: Order) => void;
  onOpenHeld: () => void;
  settings: StoreSettings;
  isActiveTable: boolean;
  onRequestVoidItem: (cartId: string) => void;
  onRequestVoidTable: () => void;
}

type Step = 'cart' | 'review' | 'payment';

const OrderPanel: React.FC<OrderPanelProps> = ({ items, onUpdateQty, onClear, onHold, onCheckout, onOpenHeld, settings, isActiveTable, onRequestVoidItem, onRequestVoidTable }) => {
  const [step, setStep] = useState<Step>('cart');
  const [discount, setDiscount] = useState(0);
  const [tip, setTip] = useState(0);
  const [received, setReceived] = useState('');
  const [paymentType, setPaymentType] = useState<'cash' | 'card' | 'eft' | 'split'>('card');
  const [split, setSplit] = useState(1);
  const [orderName, setOrderName] = useState('');

  const subtotal = items.reduce((s, i) => s + (i.finalUnitPrice * i.qty), 0);
  const total = Math.max(0, subtotal - discount + tip);
  const receivedAmount = parseFloat(received) || 0;
  const change = Math.max(0, receivedAmount - total);
  const cashInsufficient = paymentType === 'cash' && receivedAmount < total;

  const finalize = () => {
    if (cashInsufficient) return;
    const order: Order = {
      id: Math.random().toString(36).substring(7).toUpperCase(),
      items,
      subtotal,
      discount,
      tip,
      total,
      paymentType,
      status: 'completed',
      timestamp: Date.now(),
      splitCount: split,
      amountReceived: receivedAmount || total,
      changeDue: change,
      orderName: orderName || 'Order'
    };
    onCheckout(order);
    reset();
  };

  const reset = () => {
    setStep('cart');
    setDiscount(0);
    setTip(0);
    setReceived('');
    setSplit(1);
    setOrderName('');
  };

  if (step === 'cart') {
    return (
      <div className="flex flex-col h-full bg-white dark:bg-[#0A0A0A] transition-colors">
        <div className="p-8 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
          <h2 className="text-[12px] font-black uppercase tracking-[0.4em] text-slate-400 dark:text-slate-500">Current Order</h2>
          <div className="flex gap-2">
            <button onClick={onOpenHeld} className="p-3 bg-slate-50 dark:bg-white/5 hover:bg-orange-500 hover:text-white rounded-2xl text-orange-600 transition-all active-press">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </button>
            <button disabled={isActiveTable} onClick={onClear} className="p-3 bg-slate-50 dark:bg-white/5 hover:bg-rose-500 hover:text-white rounded-2xl text-rose-600 transition-all active-press disabled:opacity-40">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </div>
        </div>

        <div className="p-6 border-b border-slate-50 dark:border-white/5">
           <input 
             type="text" 
             placeholder="Customer or Table Ref..."
             value={orderName}
             onChange={(e) => setOrderName(e.target.value)}
             className="w-full bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/5 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-700 shadow-inner"
           />
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-6 no-scrollbar bg-slate-50/30 dark:bg-transparent">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center opacity-30 text-slate-400 gap-6">
              <svg className="w-20 h-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>
              <p className="text-[12px] font-black uppercase tracking-[0.4em]">Cart is Empty</p>
            </div>
          ) : (
            items.map(item => (
              <div key={item.cartId} className="bg-white dark:bg-white/5 p-6 rounded-[2rem] border border-slate-200 dark:border-white/10 space-y-4 shadow-sm dark:shadow-none hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div className="flex-1 pr-4">
                    <h4 className="font-black text-base uppercase text-slate-900 dark:text-white truncate">{item.name}</h4>
                    <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mt-1">
                      {item.selectedVariant?.name || 'Standard'} {item.selectedAddons.length > 0 && `+ ${item.selectedAddons.length} Extras`}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 block text-lg">{settings.currency}{(item.finalUnitPrice * item.qty).toFixed(2)}</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-600 font-bold uppercase tracking-widest">{settings.currency}{item.finalUnitPrice} ea</span>
                  </div>
                </div>
                
                {item.notes && (
                  <div className="px-4 py-2 bg-orange-50 dark:bg-black/20 rounded-xl border-l-4 border-orange-500">
                    <p className="text-[11px] italic text-orange-800 dark:text-orange-400/80 truncate leading-relaxed">{item.notes}</p>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-1 bg-slate-50 dark:bg-black/40 rounded-2xl p-1.5 border border-slate-200 dark:border-white/5 shadow-inner">
                    <button onClick={() => isActiveTable ? onRequestVoidItem(item.cartId) : onUpdateQty(item.cartId, -1)} className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white dark:hover:bg-white/5 text-slate-500 dark:text-slate-400 transition-colors">-</button>
                    <span className="w-10 text-center font-mono font-black text-sm text-slate-900 dark:text-white">{item.qty}</span>
                    <button onClick={() => onUpdateQty(item.cartId, 1)} className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white dark:hover:bg-white/5 text-slate-500 dark:text-slate-400 transition-colors">+</button>
                  </div>
                  <button onClick={() => isActiveTable ? onRequestVoidItem(item.cartId) : onUpdateQty(item.cartId, -1)} className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">{isActiveTable ? 'Manager Void' : 'Modify'}</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-10 bg-slate-100/50 dark:bg-[#080808] border-t border-slate-200 dark:border-white/5 space-y-8 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between items-end">
            <div>
              <p className="text-[11px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-widest">Net Subtotal</p>
              <p className="text-5xl font-black text-slate-900 dark:text-white font-mono tracking-tighter leading-none mt-2">
                {settings.currency}{subtotal.toFixed(0)}
              </p>
            </div>
            <button 
              disabled={items.length === 0}
              onClick={() => onHold(orderName || `Table ${new Date().getMinutes()}`)}
              className="px-8 py-4 rounded-2xl border border-slate-300 dark:border-white/10 text-[11px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-500 hover:bg-white dark:hover:bg-white/5 transition-all active-press"
            >
              Save Table
            </button>
          </div>

          {isActiveTable && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-500">Open table mode: waiters can add items only. Voids require manager.</p>
              <button onClick={onRequestVoidTable} className="px-4 py-2 rounded-xl border border-rose-400/40 text-rose-600 dark:text-rose-400 text-[10px] font-black uppercase tracking-widest">Void Table</button>
            </div>
          )}

          <button 
            disabled={items.length === 0}
            onClick={() => setStep('review')}
            className="w-full py-7 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 rounded-[2.5rem] font-black text-2xl text-white dark:text-black active-press transition-all flex items-center justify-center gap-5 border-b-[8px] border-emerald-700 shadow-2xl shadow-emerald-500/30"
          >
            CHECKOUT
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
          </button>
        </div>
      </div>
    );
  }

  if (step === 'review') {
    return (
      <div className="flex flex-col h-full bg-white dark:bg-[#0A0A0A] p-10 transition-colors">
        <div className="flex items-center gap-6 mb-12">
          <button onClick={() => setStep('cart')} className="w-14 h-14 flex items-center justify-center bg-slate-100 dark:bg-white/5 rounded-[1.5rem] text-slate-500 hover:text-emerald-600 transition-all active-press border border-slate-200 dark:border-white/10">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" d="M15 19l-7-7 7-7"/></svg>
          </button>
          <h2 className="text-4xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">Review</h2>
        </div>

        <div className="flex-1 space-y-12 overflow-y-auto no-scrollbar pb-10">
           <div className="space-y-6">
              <label className="text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.5em] block pl-2">Voucher / Discount (R)</label>
              <div className="grid grid-cols-3 gap-4">
                {[0, 20, 50].map(v => (
                  <button key={v} onClick={() => setDiscount(v)} className={`py-6 rounded-3xl text-sm font-black border transition-all active-press ${discount === v ? 'bg-orange-500 border-orange-600 text-white shadow-xl shadow-orange-500/20' : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-500 hover:border-orange-500/50'}`}>
                    {v === 0 ? 'None' : `-R${v}`}
                  </button>
                ))}
              </div>
           </div>

           <div className="space-y-6">
              <label className="text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.5em] block pl-2">Service Gratuity (%)</label>
              <div className="grid grid-cols-4 gap-4">
                {[0, 10, 15, 20].map(v => {
                   const calculated = Math.round(subtotal * (v/100));
                   return (
                    <button key={v} onClick={() => setTip(calculated)} className={`py-5 rounded-3xl text-[12px] font-black border transition-all active-press ${tip === calculated ? 'bg-blue-600 border-blue-700 text-white shadow-xl shadow-blue-500/20' : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-500 hover:border-blue-500/50'}`}>
                      {v}%
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-1">Manual Tip ({settings.currency})</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={tip || ''}
                  onChange={(e) => setTip(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="Enter custom tip"
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl px-4 py-3 text-sm font-black text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-700 outline-none focus:border-blue-500/40"
                />
              </div>
           </div>

           <div className="space-y-6">
              <label className="text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.5em] block pl-2">Bill Splitting</label>
              <div className="grid grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(v => (
                  <button key={v} onClick={() => setSplit(v)} className={`py-5 rounded-3xl text-sm font-black border transition-all active-press ${split === v ? 'bg-indigo-600 border-indigo-700 text-white shadow-xl shadow-indigo-500/20' : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-500 hover:border-indigo-500/50'}`}>
                    {v}
                  </button>
                ))}
              </div>
           </div>
        </div>

        <div className="pt-10 border-t border-slate-200 dark:border-white/5 space-y-8">
           <div className="flex justify-between items-end bg-slate-50 dark:bg-[#0E0E0E] p-8 rounded-[2.5rem] border border-slate-200 dark:border-white/10 shadow-inner">
              <div className="space-y-2">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">Adjustments: {settings.currency}{(tip - discount).toFixed(2)}</p>
                <p className="text-[12px] font-black text-emerald-600 dark:text-emerald-500 uppercase tracking-[0.2em]">Payable Total</p>
              </div>
              <p className="text-5xl font-black text-slate-900 dark:text-white font-mono tracking-tighter leading-none">{settings.currency}{total.toFixed(0)}</p>
           </div>
           
           <button 
             onClick={() => setStep('payment')}
             className="w-full py-7 bg-slate-900 dark:bg-white text-white dark:text-black rounded-[2.5rem] font-black text-2xl active-press flex items-center justify-center gap-5 shadow-2xl transition-all hover:opacity-90"
           >
             SELECT PAYMENT
             <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
           </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#0A0A0A] p-10 transition-colors">
      <div className="flex items-center gap-6 mb-12">
        <button onClick={() => setStep('review')} className="w-14 h-14 flex items-center justify-center bg-slate-100 dark:bg-white/5 rounded-[1.5rem] text-slate-500 hover:text-emerald-600 transition-all active-press border border-slate-200 dark:border-white/10">
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" d="M15 19l-7-7 7-7"/></svg>
        </button>
        <h2 className="text-4xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">Settlement</h2>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-16 text-center">
         <div className="space-y-4">
            <p className="text-[11px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.6em] pl-1">Final Amount</p>
            <h3 className="text-8xl font-black text-slate-900 dark:text-white font-mono tracking-tighter">{settings.currency}{total.toFixed(0)}</h3>
            {split > 1 && (
              <div className="inline-block px-5 py-2 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-black uppercase text-[12px] tracking-widest rounded-full border border-indigo-500/20">
                {settings.currency}{(total/split).toFixed(2)} Per Guest
              </div>
            )}
         </div>

         <div className="w-full space-y-6">
            <p className="text-[11px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.4em] pl-1 text-left">Tender Selection</p>
            <div className="grid grid-cols-2 gap-6">
               {[
                 { id: 'cash', label: 'Cash Payment', icon: <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"/></svg> },
                 { id: 'card', label: 'Card / NFC', icon: <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg> }
               ].map(m => (
                 <button key={m.id} onClick={() => setPaymentType(m.id as any)} className={`flex flex-col items-center gap-4 py-10 rounded-[3rem] border transition-all active-press ${paymentType === m.id ? 'bg-emerald-500 border-emerald-600 text-white dark:text-black shadow-2xl shadow-emerald-500/40' : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-500 hover:border-emerald-500/50'}`}>
                   {m.icon}
                   <span className="text-[12px] font-black uppercase tracking-[0.2em]">{m.label}</span>
                 </button>
               ))}
            </div>
         </div>

         {paymentType === 'cash' && (
           <div className="w-full space-y-6 animate-in slide-in-from-bottom-8 duration-300">
              <input 
                type="number" 
                placeholder="0.00"
                className="w-full bg-slate-50 dark:bg-[#0E0E0E] border-2 border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 text-5xl font-black text-center font-mono text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-800 outline-none focus:border-emerald-500/30 transition-all shadow-inner"
                value={received}
                onChange={(e) => setReceived(e.target.value)}
              />
              <div className="flex gap-2 justify-end">
                <button onClick={() => setReceived(total.toFixed(2))} className="px-4 py-2 rounded-xl border border-emerald-500/30 text-emerald-500 text-[10px] font-black uppercase tracking-widest">Exact Cash</button>
              </div>
              {cashInsufficient && (
                <div className="px-6 py-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-400 text-[11px] font-black uppercase tracking-widest text-center">
                  Amount received is less than total due.
                </div>
              )}
              {change > 0 && (
                <div className="flex justify-between items-center px-10 py-6 bg-orange-50 dark:bg-orange-500/10 border-2 border-orange-200 dark:border-orange-500/20 rounded-3xl shadow-sm">
                   <span className="text-[12px] font-black text-orange-700 dark:text-orange-500 uppercase tracking-[0.3em]">Change to Return</span>
                   <span className="text-4xl font-black text-slate-900 dark:text-white font-mono">{settings.currency}{change.toFixed(2)}</span>
                </div>
              )}
           </div>
         )}
      </div>

      <div className="pt-10">
        <button 
          onClick={finalize}
          disabled={cashInsufficient}
          className="w-full py-9 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-500 text-white dark:text-black rounded-[3rem] font-black text-3xl active-press border-b-[10px] border-emerald-700 shadow-2xl shadow-emerald-500/40 flex items-center justify-center gap-6 transition-all"
        >
          COMPLETE TRANSACTION
          <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4.5" d="M5 13l4 4L19 7"/></svg>
        </button>
      </div>
    </div>
  );
};

export default OrderPanel;