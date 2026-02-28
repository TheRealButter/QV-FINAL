import React from 'react';
import { Order, ShiftRecord, UserProfile, VoidEvent } from '../types';

export interface ShiftReportPayload {
  user: UserProfile;
  shift: ShiftRecord;
  completedOrders: Order[];
  voidEvents: VoidEvent[];
  totalItemsSold: number;
  totalTips: number;
  totalVoids: number;
  totalSales: number;
  reportText: string;
}

interface ShiftReportModalProps {
  payload: ShiftReportPayload;
  currency: string;
  onClose: () => void;
  onConfirmEndShift: () => Promise<void> | void;
}

const ShiftReportModal: React.FC<ShiftReportModalProps> = ({ payload, currency, onClose, onConfirmEndShift }) => {
  const handlePrint = () => {
    const popup = window.open('', '_blank', 'width=900,height=700');
    if (!popup) return;
    popup.document.write(`<pre>${payload.reportText}</pre>`);
    popup.document.close();
    popup.focus();
    popup.print();
  };

  const handleExport = () => {
    const blob = new Blob([payload.reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `shift-report-${payload.user.username}-${new Date(payload.shift.startedAt).toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSend = () => {
    const subject = encodeURIComponent(`Shift report - ${payload.user.fullName}`);
    const body = encodeURIComponent(payload.reportText.slice(0, 1800));
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-[130] bg-[#050505]/95 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/10 rounded-3xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Shift Close Report</p>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">{payload.user.fullName} • {payload.user.role}</h2>
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{new Date(payload.shift.startedAt).toLocaleString()} → {new Date().toLocaleString()}</p>
          </div>
          <button onClick={onClose} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-500">Close</button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-3"><p className="text-[10px] uppercase">Sales</p><p className="font-black text-emerald-500">{currency}{payload.totalSales.toFixed(2)}</p></div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-3"><p className="text-[10px] uppercase">Tips</p><p className="font-black">{currency}{payload.totalTips.toFixed(2)}</p></div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-3"><p className="text-[10px] uppercase">Voids</p><p className="font-black text-rose-500">{currency}{payload.totalVoids.toFixed(2)}</p></div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-3"><p className="text-[10px] uppercase">Items</p><p className="font-black">{payload.totalItemsSold}</p></div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={handlePrint} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-black uppercase">Print Report</button>
          <button onClick={handleSend} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-black uppercase">Send Report</button>
          <button onClick={handleExport} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-black uppercase">Export Full Report</button>
          <button onClick={onConfirmEndShift} className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-black uppercase">End Shift & Logout</button>
        </div>
      </div>
    </div>
  );
};

export default ShiftReportModal;
