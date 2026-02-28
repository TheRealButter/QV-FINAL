import React from 'react';
import { StaffPresence } from '../types';

interface StaffCardProps {
  member: StaffPresence;
  isCurrent: boolean;
  locked?: boolean;
  onSelect: () => void;
}

const durationLabel = (ms = 0): string => {
  if (!ms) return '--';
  const mins = Math.floor(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
};

const StaffCard: React.FC<StaffCardProps> = ({ member, isCurrent, locked = false, onSelect }) => {
  const online = member.status === 'on_shift';
  return (
    <button
      onClick={onSelect}
      disabled={locked}
      className={`w-full text-left rounded-2xl border p-4 transition-all disabled:opacity-60 disabled:cursor-not-allowed ${isCurrent ? 'border-emerald-500 bg-emerald-500/5' : 'border-slate-200 dark:border-white/10'}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="font-black text-slate-900 dark:text-white">{member.user.fullName}</p>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">{member.user.role}</p>
        </div>
        <span className={`text-[10px] font-black uppercase tracking-widest ${online ? 'text-emerald-500' : 'text-rose-500'}`}>
          {online ? 'Online' : 'Offline'}
        </span>
      </div>
      <div className="mt-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
        Shift: {durationLabel(member.shiftDurationMs)}
      </div>
      <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
        Sales Today: R{member.todaysSales.toFixed(0)}
      </div>
      {locked && (
        <div className="mt-1 text-[10px] font-black uppercase tracking-widest text-amber-500">
          Store locked
        </div>
      )}
    </button>
  );
};

export default StaffCard;
