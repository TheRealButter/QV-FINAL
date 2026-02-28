import React, { useState } from 'react';
import { bindDevice, DeviceBinding, OpeningFloatPolicy } from '../lib/registerService';

interface RegisterSetupOverlayProps {
  onComplete: (binding: DeviceBinding) => void;
}

const RegisterSetupOverlay: React.FC<RegisterSetupOverlayProps> = ({ onComplete }) => {
  const [storeId, setStoreId] = useState('STORE-1');
  const [registerName, setRegisterName] = useState('Front Counter 1');
  const [openingFloatPolicy, setOpeningFloatPolicy] = useState<OpeningFloatPolicy>('required');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const submit = async () => {
    if (!storeId.trim() || !registerName.trim()) {
      setError('Store and register name are required.');
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      const binding = await bindDevice({
        storeId: storeId.trim(),
        registerName: registerName.trim(),
        openingFloatPolicy
      });
      onComplete(binding);
    } catch {
      setError('Failed to bind this terminal. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-[#050505] flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#101010] p-6 space-y-4">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500">Register Setup</p>
        <h2 className="text-2xl font-black text-white tracking-tight">Bind this terminal to a register</h2>
        <p className="text-xs font-bold text-slate-400">A manager must bind this device before staff can start shifts.</p>

        <input
          value={storeId}
          onChange={(e) => setStoreId(e.target.value)}
          placeholder="Store ID"
          className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold text-white outline-none"
        />
        <input
          value={registerName}
          onChange={(e) => setRegisterName(e.target.value)}
          placeholder="Register name"
          className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold text-white outline-none"
        />
        <select
          value={openingFloatPolicy}
          onChange={(e) => setOpeningFloatPolicy(e.target.value as OpeningFloatPolicy)}
          className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold text-white outline-none"
        >
          <option value="required">Opening float required</option>
          <option value="optional">Opening float optional</option>
        </select>

        {error && <p className="text-[10px] font-black uppercase tracking-widest text-rose-400">{error}</p>}

        <button
          onClick={submit}
          disabled={isSaving}
          className="w-full px-4 py-3 rounded-2xl bg-emerald-500 disabled:bg-slate-600 text-white text-xs font-black uppercase tracking-widest"
        >
          {isSaving ? 'Binding terminal...' : 'Bind Terminal'}
        </button>
      </div>
    </div>
  );
};

export default RegisterSetupOverlay;
