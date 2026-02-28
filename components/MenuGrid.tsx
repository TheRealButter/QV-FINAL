import React, { useState, useMemo } from 'react';
import { MenuItem, Category } from '../types';

interface MenuGridProps {
  menu: MenuItem[];
  onAdd: (item: MenuItem) => void;
  currency: string;
}

const MenuCard = React.memo(({ item, onAdd, currency }: { item: MenuItem; onAdd: (i: MenuItem) => void; currency: string }) => (
  <button
    onClick={() => onAdd(item)}
    className="group relative flex flex-col bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/5 rounded-[2.5rem] text-left transition-all active-press hover:bg-slate-50 dark:hover:bg-[#141414] hover:border-emerald-500/30 hover:shadow-2xl dark:hover:shadow-emerald-500/5 overflow-hidden shadow-sm dark:shadow-none"
  >
    <div className="p-7 flex-1 flex flex-col">
      <div className="flex justify-between items-start mb-5">
        <div className="px-3.5 py-1.5 bg-slate-100 dark:bg-white/5 rounded-full text-[9px] font-black uppercase tracking-widest text-slate-500 border border-slate-200 dark:border-white/5">
          {item.category}
        </div>
        {item.stockCount !== -1 && item.stockCount < 15 && (
          <div className="px-3.5 py-1.5 bg-orange-500/10 rounded-full text-[9px] font-black uppercase tracking-widest text-orange-600 dark:text-orange-500 border border-orange-500/20">
            {item.stockCount} Left
          </div>
        )}
      </div>
      
      <h3 className="text-xl font-black text-slate-900 dark:text-white leading-tight mb-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-500 transition-colors uppercase tracking-tight">
        {item.name}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-500 line-clamp-2 leading-relaxed font-medium mb-8">
        {item.description || 'Premium selection prepared fresh daily.'}
      </p>

      <div className="mt-auto flex items-end justify-between">
        <div>
          <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-600 block mb-1">Retail Price</span>
          <span className="text-3xl font-black text-slate-900 dark:text-white font-mono tracking-tighter">
            {currency}{item.basePrice.toFixed(0)}
          </span>
        </div>
        
        <div className="w-14 h-14 bg-emerald-500/10 group-hover:bg-emerald-500 rounded-[1.5rem] flex items-center justify-center transition-all shadow-sm group-hover:shadow-emerald-500/30">
          <svg className="w-7 h-7 text-emerald-600 dark:text-emerald-500 group-hover:text-white dark:group-hover:text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>
        </div>
      </div>
    </div>
  </button>
));

const MenuGrid: React.FC<MenuGridProps> = ({ menu, onAdd, currency }) => {
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState<Category | 'All'>('All');

  const categories: (Category | 'All')[] = ['All', 'Mains', 'Sides', 'Drinks', 'Dessert', 'Bakery', 'Specials'];

  const filteredItems = useMemo(() => {
    return menu.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
      const matchesCat = activeCat === 'All' || item.category === activeCat;
      return matchesSearch && matchesCat && item.isAvailable && !item.deletedAt;
    });
  }, [menu, search, activeCat]);

  const popularItems = useMemo(() => menu.filter(i => !i.deletedAt).slice(0, 5), [menu]);

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 dark:bg-[#050505] overflow-hidden transition-colors">
      <div className="p-4 sm:p-6 lg:p-10 space-y-6 lg:space-y-10 bg-white/50 dark:bg-[#0A0A0A]/30 backdrop-blur-md border-b border-slate-200 dark:border-white/5">
        <div className="flex items-center justify-between gap-10">
          <div className="relative flex-1 group">
            <svg className="absolute left-7 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400 group-focus-within:text-emerald-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
            <input 
              type="text"
              placeholder="Search products..."
              className="w-full bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/5 rounded-[2rem] lg:rounded-[2.5rem] pl-14 lg:pl-16 pr-6 lg:pr-8 py-4 lg:py-6 text-base lg:text-xl font-bold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-700 outline-none focus:border-emerald-500/50 focus:ring-4 focus:ring-emerald-500/5 transition-all shadow-xl dark:shadow-2xl"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          <div className="hidden 2xl:flex items-center gap-3 bg-white/80 dark:bg-white/5 p-2 rounded-[2rem] border border-slate-200 dark:border-white/5 shadow-lg dark:shadow-sm">
             <div className="px-5 py-3 bg-emerald-500/10 text-emerald-700 dark:text-emerald-500 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] border border-emerald-500/20">
                Quick Add
             </div>
             {popularItems.map(item => (
               <button 
                 key={item.id} 
                 onClick={() => onAdd(item)}
                 className="px-5 py-3 hover:bg-emerald-500 hover:text-white dark:hover:bg-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 transition-all active-press"
               >
                 {item.name}
               </button>
             ))}
          </div>
        </div>

        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCat(cat)}
              className={`px-10 py-4 rounded-2xl text-[11px] font-black uppercase tracking-[0.3em] transition-all whitespace-nowrap border ${
                activeCat === cat 
                ? 'bg-emerald-500 text-white dark:text-black border-emerald-500 shadow-xl shadow-emerald-500/30' 
                : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/5 hover:border-emerald-500 dark:hover:border-white/10 hover:text-emerald-600 dark:hover:text-white hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-10 no-scrollbar">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 lg:gap-8">
          {filteredItems.map(item => (
            <MenuCard key={item.id} item={item} onAdd={onAdd} currency={currency} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default MenuGrid;