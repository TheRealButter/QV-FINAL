
import React, { useState, useEffect } from 'react';
import { StoreSettings } from '../types';
import * as db from '../db';

interface SettingsViewProps {
  settings: StoreSettings;
  onUpdate: (settings: StoreSettings) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdate }) => {
  const [localSettings, setLocalSettings] = useState<StoreSettings>(settings);
  const [isSaving, setIsSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleSave = async () => {
    setIsSaving(true);
    const normalizedSettings = { ...localSettings, managerPin: (localSettings.managerPin || '0000').padStart(4, '0').slice(0, 4) };
    await db.saveSettings(normalizedSettings);
    onUpdate(normalizedSettings);
    setIsSaving(false);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const updateField = (field: keyof StoreSettings, value: any) => {
    setLocalSettings(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-slate-50 dark:bg-[#080808] p-12 no-scrollbar">
      <div className="max-w-4xl mx-auto space-y-12">
        <div className="flex justify-between items-end">
          <div>
            <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.4em] mb-2">Configuration</p>
            <h2 className="text-5xl font-black text-slate-900 dark:text-white tracking-tighter">Terminal Setup</h2>
          </div>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-10 py-5 bg-emerald-500 rounded-[2rem] text-sm font-black uppercase tracking-widest text-black shadow-xl shadow-emerald-500/10 active-press disabled:opacity-50 transition-all border-b-4 border-emerald-700"
          >
            {isSaving ? 'Syncing...' : 'Save Configuration'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <section className="bg-white dark:bg-[#0E0E0E] p-10 rounded-[3.5rem] border border-slate-200 dark:border-white/5 space-y-8 shadow-sm dark:shadow-2xl">
            <h3 className="text-xl font-black uppercase tracking-tighter text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/5 pb-6">Store Identity</h3>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-1">Branch Name</label>
                <input
                  type="text"
                  value={localSettings.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 rounded-2xl px-6 py-4 text-slate-900 dark:text-white font-bold outline-none focus:border-emerald-500/30 transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-1">Physical Address</label>
                <textarea
                  value={localSettings.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 rounded-2xl px-6 py-4 text-slate-900 dark:text-white font-bold outline-none focus:border-emerald-500/30 transition-all h-24 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-1">Contact Phone</label>
                  <input
                    type="text"
                    value={localSettings.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 rounded-2xl px-6 py-4 text-slate-900 dark:text-white font-bold outline-none focus:border-emerald-500/30 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-1">VAT Number</label>
                  <input
                    type="text"
                    value={localSettings.vatNumber}
                    onChange={(e) => updateField('vatNumber', e.target.value)}
                    className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 rounded-2xl px-6 py-4 text-slate-900 dark:text-white font-bold outline-none focus:border-emerald-500/30 transition-all"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white dark:bg-[#0E0E0E] p-10 rounded-[3.5rem] border border-slate-200 dark:border-white/5 space-y-8 shadow-sm dark:shadow-2xl">
            <h3 className="text-xl font-black uppercase tracking-tighter text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/5 pb-6">Operational Rules</h3>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-1">Default UI Mode</label>
                <div className="flex gap-3">
                  {['light', 'dark'].map(t => (
                    <button
                      key={t}
                      onClick={() => updateField('theme', t)}
                      className={`flex-1 py-4 rounded-2xl border font-black uppercase tracking-widest text-[10px] transition-all active-press ${localSettings.theme === t ? 'bg-slate-900 dark:bg-white text-white dark:text-black border-slate-900 dark:border-white shadow-lg' : 'bg-slate-50 dark:bg-black/40 border-slate-200 dark:border-white/5 text-slate-400'}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-1">Currency Symbol</label>
                <div className="flex gap-3">
                  {['R', '$', '€', '£'].map(curr => (
                    <button
                      key={curr}
                      onClick={() => updateField('currency', curr)}
                      className={`flex-1 py-4 rounded-2xl border font-black transition-all active-press ${localSettings.currency === curr ? 'bg-slate-900 dark:bg-white text-white dark:text-black border-slate-900 dark:border-white shadow-lg' : 'bg-slate-50 dark:bg-black/40 border-slate-200 dark:border-white/5 text-slate-400'}`}
                    >
                      {curr}
                    </button>
                  ))}
                </div>
              </div>


              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-1">Manager PIN (4 digits)</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={localSettings.managerPin || ''}
                  onChange={(e) => updateField('managerPin', e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="0000"
                  className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 rounded-2xl px-6 py-4 text-slate-900 dark:text-white font-bold outline-none focus:border-emerald-500/30 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-700"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-1">Low Supply Threshold</label>
                <div className="flex items-center gap-6 bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 rounded-2xl p-4 shadow-inner">
                  <button onClick={() => updateField('lowStockThreshold', Math.max(0, localSettings.lowStockThreshold - 5))} className="w-12 h-12 rounded-xl bg-white dark:bg-white/5 hover:bg-white/10 text-slate-900 dark:text-white font-black text-xl">-</button>
                  <span className="flex-1 text-center text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">{localSettings.lowStockThreshold}</span>
                  <button onClick={() => updateField('lowStockThreshold', localSettings.lowStockThreshold + 5)} className="w-12 h-12 rounded-xl bg-white dark:bg-white/5 hover:bg-white/10 text-slate-900 dark:text-white font-black text-xl">+</button>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="text-center opacity-30 py-8">
          <p className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-500">QuickServe POS Commercial v4.0.0 • Cape Town</p>
        </div>
      </div>

      {showToast && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 bg-emerald-500 text-black px-10 py-5 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl animate-in slide-in-from-bottom-8 duration-300 z-[100] border-b-4 border-emerald-700">
          Terminal Config Synced
        </div>
      )}
    </div>
  );
};

export default SettingsView;
