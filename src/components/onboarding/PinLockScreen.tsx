import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';

export const PinLockScreen: React.FC = () => {
  const { profile, unlockWithPin } = useNexus();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockWithPin(pin)) {
      setError('PIN tidak sesuai. Silakan coba lagi.');
      setPin('');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#0A111E] flex items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-6 sm:p-8 text-center space-y-5 shadow-sm"
      >
        <div className="w-12 h-12 rounded-2xl bg-[#0F2342] dark:bg-[#4B83C3] text-white flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            HOME NEXUS Terkunci
          </h1>
          <p className="text-sm text-[#5A677D] dark:text-slate-400 mt-1">
            Masukkan PIN untuk membuka data {profile?.familyName || 'keluarga'}.
          </p>
        </div>

        {error && (
          <div role="alert" className="text-xs text-red-600 dark:text-red-400 font-medium">
            {error}
          </div>
        )}

        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, ''));
            setError('');
          }}
          placeholder="Masukkan PIN"
          aria-label="Masukkan PIN keamanan"
          autoFocus
          className="w-full min-h-[48px] text-center font-mono text-lg tracking-[0.4em] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] text-[#0F2342] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4B83C3]"
        />

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold hover:bg-[#162D50] transition-colors"
        >
          Buka Kunci
        </button>
      </form>
    </div>
  );
};
