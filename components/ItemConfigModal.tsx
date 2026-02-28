
import React, { useState } from 'react';
import { MenuItem, Variant, Addon } from '../types';

interface ItemConfigModalProps {
  item: MenuItem;
  onClose: () => void;
  onConfirm: (item: MenuItem, variant: Variant | undefined, addons: Addon[], notes: string) => void;
  currency: string;
}

const ItemConfigModal: React.FC<ItemConfigModalProps> = ({ item, onClose, onConfirm, currency }) => {
  const [selectedVariant, setSelectedVariant] = useState<Variant | undefined>(item.variants?.[0]);
  const [selectedAddons, setSelectedAddons] = useState<Addon[]>([]);
  const [notes, setNotes] = useState('');

  const toggleAddon = (addon: Addon) => {
    setSelectedAddons(prev => prev.find(a => a.id === addon.id) ? prev.filter(a => a.id !== addon.id) : [...prev, addon]);
  };

  const totalPrice = item.basePrice + (selectedVariant?.price || 0) + selectedAddons.reduce((s, a) => s + a.price, 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-[#050505]/95 backdrop-blur-xl flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/5 rounded-[3rem] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="p-10 pb-0 space-y-2">
           <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.4em]">{item.category}</p>
           <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">{item.name}</h2>
           <p className="text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed">{item.description}</p>
        </div>

        <div className="flex-1 p-10 space-y-10 overflow-y-auto no-scrollbar">
          {item.variants && item.variants.length > 0 && (
            <div className="space-y-4">
               <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.3em]">Selection Option</h4>
               <div className="grid grid-cols-2 gap-3">
                 {item.variants.map(v => (
                   <button 
                     key={v.id} 
                     onClick={() => setSelectedVariant(v)}
                     className={`p-6 rounded-3xl border text-left transition-all active-press ${selectedVariant?.id === v.id ? 'bg-emerald-500 border-emerald-500 text-black shadow-lg' : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/5 text-slate-500'}`}
                   >
                     <p className="text-xs font-black uppercase tracking-widest">{v.name}</p>
                     <p className="text-lg font-black font-mono mt-1">+{currency}{v.price}</p>
                   </button>
                 ))}
               </div>
            </div>
          )}

          {item.addons && item.addons.length > 0 && (
            <div className="space-y-4">
               <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.3em]">Kitchen Extras</h4>
               <div className="grid grid-cols-2 gap-3">
                 {item.addons.map(a => {
                    const active = selectedAddons.find(sa => sa.id === a.id);
                    return (
                      <button 
                        key={a.id} 
                        onClick={() => toggleAddon(a)}
                        className={`p-5 rounded-3xl border text-left transition-all flex items-center justify-between active-press ${active ? 'bg-blue-500 border-blue-500 text-white shadow-lg' : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/5 text-slate-500'}`}
                      >
                        <div>
                          <p className="text-[11px] font-black uppercase tracking-widest">{a.name}</p>
                          <p className="text-sm font-black font-mono mt-0.5">+{currency}{a.price}</p>
                        </div>
                        {active && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7"/></svg>}
                      </button>
                    );
                 })}
               </div>
            </div>
          )}

          <div className="space-y-4">
             <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.3em]">Kitchen Memo</h4>
             <textarea 
               placeholder="Order preferences..."
               className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-3xl p-6 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-700 outline-none focus:border-emerald-500/20 resize-none h-24"
               value={notes}
               onChange={(e) => setNotes(e.target.value)}
             />
          </div>
        </div>

        <div className="p-10 pt-0 flex gap-4">
          <button onClick={onClose} className="flex-1 py-5 rounded-[2rem] bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest text-xs hover:text-rose-500 transition-all active-press">Discard</button>
          <button 
            onClick={() => onConfirm(item, selectedVariant, selectedAddons, notes)}
            className="flex-[2] py-5 rounded-[2rem] bg-emerald-500 text-black font-black uppercase tracking-[0.2em] text-sm active-press flex items-center justify-center gap-3 border-b-4 border-emerald-700 shadow-xl shadow-emerald-500/10"
          >
            CONFIRM 
            <span className="font-mono">{currency}{totalPrice}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ItemConfigModal;
