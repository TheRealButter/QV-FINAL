import React, { useMemo, useState } from 'react';
import { StaffPresence, UserProfile } from '../types';
import StaffCard from './StaffCard';

interface StaffBoardProps {
  members: StaffPresence[];
  currentUserId?: string;
  requireManager?: boolean;
  storeSessionActive?: boolean;
  onAuthenticate: (user: UserProfile, pin: string) => Promise<{ success: boolean; error?: string }>;
  onLogoutAttempt: (user: UserProfile) => Promise<{ success: boolean; error?: string }>;
  onClose: () => void;
}

const StaffBoard: React.FC<StaffBoardProps> = ({ members, currentUserId, requireManager = false, storeSessionActive = true, onAuthenticate, onLogoutAttempt, onClose }) => {
  const [selectedUserId, setSelectedUserId] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const visibleMembers = useMemo(
    () => members.filter((member) => (requireManager ? member.user.role === 'manager' : true)),
    [members, requireManager]
  );

  const selectedMember = visibleMembers.find((member) => member.user.id === selectedUserId);

  const isLockedForStoreActivation = (member: StaffPresence): boolean => {
    if (requireManager) return member.user.role !== 'manager';
    if (storeSessionActive) return false;
    return member.user.role !== 'manager' && member.status !== 'on_shift';
  };

  const submitPin = async () => {
    if (!selectedMember || isLockedForStoreActivation(selectedMember)) return;
    setIsBusy(true);
    setError('');
    const result = await onAuthenticate(selectedMember.user, pin);
    if (!result.success) setError(result.error || 'PIN validation failed.');
    setIsBusy(false);
  };

  const logoutSelected = async () => {
    if (!selectedMember) return;
    setIsBusy(true);
    setError('');
    const result = await onLogoutAttempt(selectedMember.user);
    if (!result.success) setError(result.error || 'Unable to close shift.');
    else {
      setSelectedUserId('');
      setPin('');
    }
    setIsBusy(false);
  };

  return (
    <div data-testid="staff-board-overlay" className="fixed inset-0 z-[100] bg-[#050505]/95 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/10 rounded-3xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Staff Board</p>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Tap staff, enter PIN to unlock or start shift.</h2>
          </div>
          <button onClick={onClose} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-500">Close</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3 max-h-[420px] overflow-auto pr-1">
            {visibleMembers.map((member) => (
              <StaffCard
                key={member.user.id}
                member={member}
                isCurrent={member.user.id === selectedUserId || member.user.id === currentUserId}
                locked={isLockedForStoreActivation(member)}
                onSelect={() => {
                  if (isLockedForStoreActivation(member)) return;
                  setSelectedUserId(member.user.id);
                  setPin('');
                  setError('');
                }}
              />
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-3 bg-slate-50 dark:bg-white/5">
            {!storeSessionActive && !requireManager && (
              <p className="text-[10px] font-black uppercase tracking-widest text-amber-500">Store locked. Manager must login first.</p>
            )}
            {!selectedMember ? <p className="text-xs font-bold text-slate-500">Select a staff profile.</p> : (
              <>
                <p className="text-sm font-black text-slate-900 dark:text-white">{selectedMember.user.fullName}</p>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{selectedMember.user.role}</p>
                {isLockedForStoreActivation(selectedMember) && <p className="text-[10px] font-black uppercase tracking-widest text-amber-500">Store locked. Manager must login first.</p>}
                <input
                  disabled={isLockedForStoreActivation(selectedMember)}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={selectedMember.status === 'on_shift' ? 'Re-enter PIN to unlock' : 'Enter PIN'}
                  className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none"
                />
                <button onClick={submitPin} disabled={isBusy || pin.length < 4 || isLockedForStoreActivation(selectedMember)} className="w-full px-4 py-3 rounded-2xl bg-emerald-500 disabled:bg-slate-300 text-white text-xs font-black uppercase tracking-widest">{isBusy ? 'Authorizing...' : (selectedMember.status === 'on_shift' ? 'Unlock Terminal' : 'Login & Start Shift')}</button>
                {selectedMember.status === 'on_shift' && (
                  <button onClick={logoutSelected} disabled={isBusy} className="w-full px-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 disabled:opacity-60 text-xs font-black uppercase tracking-widest">{isBusy ? 'Closing...' : 'Logout & End Shift'}</button>
                )}
                {error && <p className="text-[10px] font-black uppercase tracking-widest text-rose-500">{error}</p>}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffBoard;
