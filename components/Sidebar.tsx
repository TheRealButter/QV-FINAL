import React from 'react';
import { ViewState } from '../types';

interface SidebarProps {
  activeView: ViewState;
  onNavigate: (v: ViewState) => void;
  heldCount: number;
}

const Sidebar: React.FC<SidebarProps> = ({ activeView, onNavigate, heldCount }) => {
  const items = [
    { id: 'pos', label: 'Terminal', icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
    )},
    { id: 'tables', label: 'Tables', icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 7h18M6 7v11m12-11v11M4 18h16M9 11h6"/></svg>
    )},
    { id: 'history', label: 'History', icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
    )},
    { id: 'inventory', label: 'Stock', icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>
    )},
    { id: 'manager', label: 'Insights', icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
    )},
    { id: 'settings', label: 'Setup', icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg>
    )},
  ];

  return (
    <nav className="md:w-24 md:h-full fixed md:relative bottom-0 left-0 right-0 z-30 bg-white dark:bg-[#0A0A0A] border-t md:border-t-0 md:border-r border-slate-200 dark:border-white/5 flex md:flex-col items-center justify-around md:justify-start px-2 py-2 md:py-10 md:gap-8 shadow-2xl transition-colors">
      <div className="hidden md:flex w-14 h-14 bg-emerald-500 rounded-2xl items-center justify-center font-black text-2xl text-white shadow-xl shadow-emerald-500/30 mb-10 active-press">
        Q
      </div>

      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onNavigate(item.id as ViewState)}
          className={`group flex flex-col items-center gap-1 md:gap-2 p-2.5 md:p-3.5 rounded-2xl md:rounded-3xl transition-all relative active-press ${
            activeView === item.id
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 shadow-sm'
              : 'text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-slate-300'
          }`}
        >
          {item.icon}
          <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest">{item.label}</span>

          {['pos', 'tables'].includes(item.id) && heldCount > 0 && (
            <div className="absolute -top-1 -right-1 w-5 h-5 md:w-6 md:h-6 bg-orange-500 text-white text-[9px] md:text-[10px] font-black rounded-full border-2 border-white dark:border-[#0A0A0A] flex items-center justify-center shadow-lg animate-pulse">
              {heldCount}
            </div>
          )}

          {activeView === item.id && (
            <div className="hidden md:block absolute left-[-26px] top-1/2 -translate-y-1/2 w-1.5 h-10 bg-emerald-500 rounded-r-full shadow-[4px_0_15px_rgba(16,185,129,0.5)]"></div>
          )}
        </button>
      ))}
    </nav>
  );
};

export default Sidebar;
