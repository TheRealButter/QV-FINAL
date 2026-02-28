import React from 'react';

interface TerminalLockOverlayProps {
  reason: 'logout' | 'shift_end' | 'idle_timeout' | 'manual';
  onUnlock: () => void;
}

const reasonLabel: Record<TerminalLockOverlayProps['reason'], string> = {
  logout: 'Logged out',
  shift_end: 'Shift ended',
  idle_timeout: 'Idle timeout',
  manual: 'Terminal locked'
};

const TerminalLockOverlay: React.FC<TerminalLockOverlayProps> = ({ reason, onUnlock }) => {
  return (
    <div className="fixed inset-0 z-[110] bg-[#050505] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#101010] p-6 space-y-4 text-center">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500">Device Lock Mode</p>
        <h2 className="text-3xl font-black text-white tracking-tight">Terminal Locked</h2>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{reasonLabel[reason]}</p>
        <p className="text-xs font-bold text-slate-400">Unlock with user login or PIN to resume this terminal.</p>
        <button
          onClick={onUnlock}
          className="w-full px-4 py-3 rounded-2xl bg-emerald-500 text-white text-xs font-black uppercase tracking-widest"
        >
          Unlock Terminal
        </button>
      </div>
    </div>
  );
};

export default TerminalLockOverlay;
