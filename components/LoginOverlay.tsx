import React, { useMemo, useState } from 'react';
import { UserProfile } from '../types';

interface LoginOverlayProps {
  users: UserProfile[];
  currentUserId?: string;
  requireManager?: boolean;
  onLogin: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  onPinLogin?: (username: string, pin: string) => Promise<{ success: boolean; error?: string }>;
  onLogoutUser: (userId: string) => void;
  onClose: () => void;
}

const LoginOverlay: React.FC<LoginOverlayProps> = ({ users, currentUserId, requireManager = false, onLogin, onPinLogin, onLogoutUser, onClose }) => {
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [password, setPassword] = useState('');
  const [quickPin, setQuickPin] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const visibleUsers = useMemo(() => {
    return users
      .filter((user) => user.status === 'active')
      .filter((user) => (requireManager ? user.role === 'manager' : true))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [requireManager, users]);

  const selectedUser = visibleUsers.find((user) => user.id === selectedUserId);
  const canPinLogin = Boolean(selectedUser?.pinHash && onPinLogin);

  const submitPassword = async () => {
    if (!selectedUser) return;
    setIsSubmitting(true);
    setError('');
    const result = await onLogin(selectedUser.username, password);
    if (!result.success) setError(result.error || 'Login failed');
    setIsSubmitting(false);
  };

  const submitPin = async () => {
    if (!selectedUser || !onPinLogin) return;
    setIsSubmitting(true);
    setError('');
    const result = await onPinLogin(selectedUser.username, quickPin);
    if (!result.success) setError(result.error || 'PIN login failed');
    setIsSubmitting(false);
  };

  return (
    <div data-testid="login-overlay" className="fixed inset-0 z-[100] bg-[#050505]/95 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-white dark:bg-[#0E0E0E] border border-slate-200 dark:border-white/10 rounded-3xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Shift Boarding</p>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">{requireManager ? 'Manager approval required' : 'Sign in / Sign out users'}</h2>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">Select a profile to login or logout. Active profile is marked as logged in.</p>
          </div>
          <button onClick={onClose} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-500">Close</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3 max-h-[420px] overflow-auto pr-1">
            {visibleUsers.map((user) => {
              const isLoggedIn = currentUserId === user.id;
              return (
                <button
                  key={user.id}
                  onClick={() => {
                    setSelectedUserId(user.id);
                    setPassword('');
                    setQuickPin('');
                    setError('');
                  }}
                  className={`w-full text-left rounded-2xl border px-4 py-3 transition-all ${selectedUserId === user.id ? 'border-emerald-500 bg-emerald-500/5' : 'border-slate-200 dark:border-white/10'}`}
                >
                  <p className="font-black text-sm text-slate-900 dark:text-white">{user.fullName}</p>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">{user.role} • {user.username}</p>
                  <p className={`text-[10px] font-black uppercase tracking-widest mt-2 ${isLoggedIn ? 'text-emerald-600' : 'text-slate-500 dark:text-slate-400'}`}>{isLoggedIn ? 'Logged in' : 'Not logged in'}</p>
                </button>
              );
            })}
            {visibleUsers.length === 0 && <p className="text-xs text-slate-500">No active profiles available.</p>}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-3 bg-slate-50 dark:bg-white/5">
            {!selectedUser ? (
              <p className="text-xs font-bold text-slate-500">Select a user profile from the list.</p>
            ) : currentUserId === selectedUser.id ? (
              <>
                <p className="text-sm font-black text-slate-900 dark:text-white">{selectedUser.fullName} is currently logged in.</p>
                <button
                  onClick={() => {
                    onLogoutUser(selectedUser.id);
                    setSelectedUserId('');
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-rose-500 text-white text-xs font-black uppercase tracking-widest"
                >
                  Logout user
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-black text-slate-900 dark:text-white">Login as {selectedUser.fullName}</p>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none"
                />
                <button
                  disabled={isSubmitting || !password.trim()}
                  onClick={submitPassword}
                  className="w-full px-4 py-3 rounded-2xl bg-emerald-500 disabled:bg-slate-300 text-white text-xs font-black uppercase tracking-widest"
                >
                  {isSubmitting ? 'Signing in...' : 'Sign in with password'}
                </button>

                <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">PIN login</p>
                  <input
                    value={quickPin}
                    onChange={(e) => setQuickPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="PIN"
                    className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white outline-none"
                  />
                  <button
                    disabled={isSubmitting || !canPinLogin || quickPin.length < 4}
                    onClick={submitPin}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-900 dark:bg-white disabled:bg-slate-300 text-white dark:text-slate-900 text-xs font-black uppercase tracking-widest"
                  >
                    {isSubmitting ? 'Signing in...' : 'Sign in with PIN'}
                  </button>
                </div>
                {error && <p className="text-[10px] font-black uppercase tracking-widest text-rose-500">{error}</p>}
              </>
            )}
            <p className="text-[10px] font-bold text-slate-400">Default manager credentials: <span className="font-mono">manager / 0000</span></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginOverlay;
