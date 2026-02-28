import React, { useEffect, useState } from 'react';

const MAX_ATTEMPTS = 3;
const LOCKOUT_MS = 30_000;

interface PinOverlayProps {
  onSuccess: () => void | Promise<void>;
  onClose: () => void;
  expectedPin?: string;
  pinLength?: number;
  onValidate?: (pin: string) => boolean | Promise<boolean>;
  title?: string;
  subtitle?: string;
}

const PinOverlay: React.FC<PinOverlayProps> = ({ onSuccess, onClose, expectedPin = '000', pinLength, onValidate, title = 'Security Gate', subtitle = 'Manager Authentication Required' }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);

  const isLocked = Boolean(lockedUntil && lockedUntil > Date.now());
  const remainingSeconds = isLocked && lockedUntil ? Math.ceil((lockedUntil - Date.now()) / 1000) : 0;


  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const requiredPinLength = pinLength || expectedPin.length || 4;

  const handleKeypad = async (num: string) => {
    if (isLocked) return;
    setError(false);
    if (pin.length < requiredPinLength) {
      const newPin = pin + num;
      setPin(newPin);
      if (newPin.length === requiredPinLength) {
        const isValid = onValidate ? await onValidate(newPin) : newPin === expectedPin;
        if (isValid) {
          await onSuccess();
        } else {
          const nextAttempts = attempts + 1;
          setAttempts(nextAttempts);
          setError(true);
          if (window.navigator.vibrate) window.navigator.vibrate([100, 50, 100]);
          if (nextAttempts >= MAX_ATTEMPTS) {
            setLockedUntil(Date.now() + LOCKOUT_MS);
            setAttempts(0);
          }
          setTimeout(() => setPin(''), 500);
        }
      }
    }
  };

  return (
    <div data-testid="pin-overlay" className="fixed inset-0 z-50 bg-[#050505]/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
      <div className="w-full max-w-sm space-y-12">
        <div className="text-center space-y-3">
            <h2 className="text-4xl font-black text-white tracking-tighter">{title}</h2>
            <p className="text-slate-600 font-black uppercase text-[10px] tracking-[0.4em]">{subtitle}</p>
        </div>

        <div className="flex justify-center gap-5">
            {[...Array(Math.max(3, requiredPinLength))].map((_, i) => (
                <div 
                    key={i} 
                    className={`w-5 h-5 rounded-full border-2 transition-all duration-300 ${
                        pin.length > i ? 'bg-emerald-500 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'border-white/10'
                    } ${error ? 'bg-rose-500 border-rose-500 animate-shake' : ''}`}
                />
            ))}
        </div>

        <div className="grid grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                <button 
                    key={num}
                    onClick={() => handleKeypad(num.toString())}
                    disabled={isLocked}
                    className="h-24 bg-white/5 hover:bg-white/10 border border-white/5 rounded-[2rem] text-3xl font-black text-white active-press transition-all disabled:opacity-30"
                >
                    {num}
                </button>
            ))}
            <button 
                data-testid="pin-overlay-close"
                onClick={onClose}
                className="h-24 text-slate-500 font-black uppercase text-[10px] tracking-widest active-press"
            >
                Esc
            </button>
            <button 
                onClick={() => handleKeypad('0')}
                disabled={isLocked}
                className="h-24 bg-white/5 hover:bg-white/10 border border-white/5 rounded-[2rem] text-3xl font-black text-white active-press transition-all disabled:opacity-30"
            >
                0
            </button>
            <button 
                onClick={() => setPin('')}
                className="h-24 text-rose-500 font-black uppercase text-[10px] tracking-widest active-press"
            >
                Clear
            </button>
        </div>

        <p className="text-center text-slate-800 text-[10px] font-black uppercase tracking-widest">Manager PIN Protected</p>
      </div>
    </div>
  );
};

export default PinOverlay;
