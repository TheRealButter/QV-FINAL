import React, { useMemo, useState } from 'react';
import { MenuItem, StoreSettings, Category } from '../types';
import * as db from '../db';
import { applyFiniteStockAvailability, toggleInfiniteStockState } from '../lib/inventory';

interface InventoryViewProps {
  menu: MenuItem[];
  onUpdate: (menu: MenuItem[]) => void;
  settings: StoreSettings;
}

type StockFilter = 'all' | 'low' | 'out';

const categoryOptions: Category[] = ['Mains', 'Sides', 'Drinks', 'Dessert', 'Bakery', 'Specials'];

const InventoryView: React.FC<InventoryViewProps> = ({ menu, onUpdate, settings }) => {
  const [search, setSearch] = useState('');
  const [showNewItemForm, setShowNewItemForm] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<Category>('Mains');
  const [newItemPrice, setNewItemPrice] = useState('0');
  const [newItemStock, setNewItemStock] = useState('0');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return menu.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (stockFilter === 'all') return true;
      if (stockFilter === 'out') return item.stockCount === 0;
      return item.stockCount !== -1 && item.stockCount <= settings.lowStockThreshold;
    });
  }, [menu, search, stockFilter, settings.lowStockThreshold]);

  const saveMenu = async (nextMenu: MenuItem[]) => {
    onUpdate(nextMenu);
    await db.saveMenu(nextMenu);
  };

  const updateStock = async (id: string, delta: number) => {
    const nextMenu = menu.map(item => {
      if (item.id !== id) return item;
      if (item.stockCount === -1) return item;

      return applyFiniteStockAvailability(item, item.stockCount + delta);
    });

    await saveMenu(nextMenu);
  };

  const setStockValue = async (id: string, value: string) => {
    const parsed = Number(value);
    if (Number.isNaN(parsed)) return;

    const nextMenu = menu.map(item => {
      if (item.id !== id) return item;
      if (item.stockCount === -1) return item;

      return applyFiniteStockAvailability(item, parsed);
    });

    await saveMenu(nextMenu);
  };

  const setPriceValue = async (id: string, value: string) => {
    const parsed = Number(value);
    if (Number.isNaN(parsed) || parsed < 0) return;
    const nextMenu = menu.map(item => item.id === id ? { ...item, basePrice: parsed } : item);
    await saveMenu(nextMenu);
  };

  const toggleInfiniteStock = async (id: string) => {
    const nextMenu = menu.map(item => {
      if (item.id !== id) return item;

      return toggleInfiniteStockState(item);
    });

    await saveMenu(nextMenu);
  };

  const toggleAvailability = async (id: string) => {
    const nextMenu = menu.map(item => item.id === id ? { ...item, isAvailable: !item.isAvailable } : item);
    await saveMenu(nextMenu);
  };

  const deleteProduct = async (id: string) => {
    if (!window.confirm('Delete this product from inventory? This cannot be undone.')) return;
    await saveMenu(menu.filter(item => item.id !== id));
  };

  const addNewProduct = async () => {
    const trimmedName = newItemName.trim();
    const parsedPrice = Number(newItemPrice);
    const parsedStock = Math.max(0, Math.floor(Number(newItemStock)));

    if (!trimmedName || Number.isNaN(parsedPrice) || parsedPrice < 0 || Number.isNaN(parsedStock)) return;

    const duplicate = menu.some(item => item.name.trim().toLowerCase() === trimmedName.toLowerCase());
    if (duplicate) {
      window.alert('A product with this name already exists. Please use a unique product name.');
      return;
    }

    const newItem: MenuItem = {
      id: `item-${Date.now()}`,
      name: trimmedName,
      basePrice: parsedPrice,
      category: newItemCategory,
      stockCount: parsedStock,
      isAvailable: parsedStock > 0,
      description: ''
    };

    const nextMenu = [...menu, newItem];
    await saveMenu(nextMenu);

    setNewItemName('');
    setNewItemPrice('0');
    setNewItemStock('0');
    setNewItemCategory('Mains');
    setShowNewItemForm(false);
  };

  return (
    <div className="h-full w-full overflow-hidden flex flex-col bg-slate-50 dark:bg-[#080808] p-4 sm:p-6 lg:p-10 space-y-6 lg:space-y-10 transition-colors">
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-end gap-4">
        <div>
          <p className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-[0.4em] mb-2">Inventory System</p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tighter">Stock Controls</h2>
        </div>
        <div className="relative w-full lg:w-96 group">
          <svg className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          <input
            data-testid="inventory-search"
            type="text"
            placeholder="Search items..."
            className="w-full bg-white/5 border border-white/5 rounded-2xl pl-14 pr-4 py-3 text-sm font-bold placeholder:text-slate-700 outline-none focus:border-emerald-500/20 transition-all text-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All' },
          { id: 'low', label: 'Low Stock' },
          { id: 'out', label: 'Out of Stock' }
        ].map(filter => (
          <button
            key={filter.id}
            data-testid={`inventory-filter-${filter.id}`}
            onClick={() => setStockFilter(filter.id as StockFilter)}
            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border ${stockFilter === filter.id ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400' : 'bg-white/5 border-white/10 text-slate-400'}`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {showNewItemForm && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-black/40 border border-white/10 rounded-2xl p-4">
          <input data-testid="inventory-new-name" value={newItemName} onChange={(e) => setNewItemName(e.target.value)} placeholder="New product name" className="md:col-span-2 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-semibold" />
          <select data-testid="inventory-new-category" value={newItemCategory} onChange={(e) => setNewItemCategory(e.target.value as Category)} className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-semibold">
            {categoryOptions.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
          <input data-testid="inventory-new-price" type="number" min={0} step="0.01" value={newItemPrice} onChange={(e) => setNewItemPrice(e.target.value)} placeholder="Price" className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-semibold" />
          <input data-testid="inventory-new-stock" type="number" min={0} step={1} value={newItemStock} onChange={(e) => setNewItemStock(e.target.value)} placeholder="Stock" className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-semibold" />
          <div className="md:col-span-3 flex justify-end gap-2">
            <button onClick={() => setShowNewItemForm(false)} className="px-4 py-2 rounded-xl border border-white/10 text-slate-300 text-xs font-black uppercase tracking-widest">Cancel</button>
            <button data-testid="inventory-save-product" onClick={addNewProduct} className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black uppercase tracking-widest">Save Product</button>
          </div>
        </div>
      )}

      <div className="flex-1 bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/5 rounded-3xl overflow-hidden flex flex-col shadow-sm dark:shadow-2xl min-h-0">
        <div className="overflow-y-auto flex-1 no-scrollbar">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 dark:bg-black/40 text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 dark:text-slate-600 sticky top-0 z-10 backdrop-blur-xl">
              <tr>
                <th className="px-4 lg:px-8 py-4">Item</th>
                <th className="px-4 lg:px-8 py-4">Status</th>
                <th className="px-4 lg:px-8 py-4">Price</th>
                <th className="px-4 lg:px-8 py-4">Current Stock</th>
                <th className="px-4 lg:px-8 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/5">
              {filtered.map(item => {
                const lowStock = item.stockCount !== -1 && item.stockCount <= settings.lowStockThreshold;
                return (
                  <tr key={item.id} className="hover:bg-white/[0.02] transition-colors" data-testid={`inventory-row-${item.id}`}>
                    <td className="px-4 lg:px-8 py-5">
                      <p className="font-black text-slate-900 dark:text-white uppercase text-sm lg:text-base">{item.name}</p>
                      <p className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-widest mt-1">{item.category}</p>
                    </td>
                    <td className="px-4 lg:px-8 py-5">
                      <button
                        data-testid={`inventory-toggle-${item.id}`}
                        onClick={() => toggleAvailability(item.id)}
                        className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all ${item.isAvailable ? 'text-emerald-600 dark:text-emerald-500 border-emerald-500/20 bg-emerald-500/5' : 'text-slate-500 dark:text-slate-600 border-slate-200 dark:border-white/5 bg-slate-100 dark:bg-white/5 opacity-80'}`}
                      >
                        {item.isAvailable ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td className="px-4 lg:px-8 py-5">
                      <input
                        data-testid={`inventory-price-${item.id}`}
                        type="number"
                        min={0}
                        step="0.01"
                        value={item.basePrice}
                        onChange={(e) => setPriceValue(item.id, e.target.value)}
                        className="w-24 bg-black/30 border border-white/10 rounded-lg px-2 py-1 text-white font-bold"
                      />
                    </td>
                    <td className="px-4 lg:px-8 py-5">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center bg-slate-100 dark:bg-black/40 rounded-2xl p-1 border border-slate-200 dark:border-white/5">
                          <button disabled={item.stockCount === -1} onClick={() => updateStock(item.id, -10)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-200 dark:hover:bg-white/5 text-slate-500 dark:text-slate-600 font-bold disabled:opacity-30">-10</button>
                          <button disabled={item.stockCount === -1} onClick={() => updateStock(item.id, -1)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-200 dark:hover:bg-white/5 text-slate-600 dark:text-slate-400 font-black disabled:opacity-30">-</button>
                          {item.stockCount === -1 ? (
                            <div className="w-16 text-center">
                              <span className="text-xl font-black font-mono tracking-tighter text-slate-900 dark:text-white">∞</span>
                            </div>
                          ) : (
                            <input
                              data-testid={`inventory-stock-${item.id}`}
                              type="number"
                              min={0}
                              value={item.stockCount}
                              onChange={(e) => setStockValue(item.id, e.target.value)}
                              className={`w-16 bg-transparent text-center text-lg font-black font-mono tracking-tighter outline-none ${lowStock ? 'text-orange-500' : 'text-slate-900 dark:text-white'}`}
                            />
                          )}
                          <button disabled={item.stockCount === -1} onClick={() => updateStock(item.id, 1)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-200 dark:hover:bg-white/5 text-slate-600 dark:text-slate-400 font-black disabled:opacity-30">+</button>
                          <button disabled={item.stockCount === -1} onClick={() => updateStock(item.id, 10)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-200 dark:hover:bg-white/5 text-slate-500 dark:text-slate-600 font-bold disabled:opacity-30">+10</button>
                        </div>
                        <button onClick={() => toggleInfiniteStock(item.id)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest hover:text-emerald-600 dark:hover:text-emerald-500">
                          {item.stockCount === -1 ? 'Use Finite' : 'Set Infinite'}
                        </button>
                        {lowStock && <span className="text-[9px] font-black text-orange-500 uppercase tracking-[0.2em]">Low Supply</span>}
                      </div>
                    </td>
                    <td className="px-4 lg:px-8 py-5 text-right">
                      <button data-testid={`inventory-delete-${item.id}`} onClick={() => deleteProduct(item.id)} className="px-3 py-2 rounded-xl border border-rose-500/20 text-rose-400 text-[10px] font-black uppercase tracking-widest">Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 lg:px-8 py-4 border-t border-white/5 bg-black/40 flex flex-col sm:flex-row gap-3 sm:justify-between sm:items-center">
          <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Showing {filtered.length} SKUs in Terminal</p>
          <button data-testid="inventory-toggle-new-form" onClick={() => setShowNewItemForm(prev => !prev)} className="text-emerald-500 text-[10px] font-black uppercase tracking-widest hover:underline">
            {showNewItemForm ? 'Close Product Entry' : '+ New Product Entry'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InventoryView;
