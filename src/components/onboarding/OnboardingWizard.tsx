import React, { useState } from 'react';
import { ArrowRight, Check, Plus, Shield, Trash2, Users } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { FamilyMember } from '../../types/nexus';
import { createId } from '../../utils/formatters';
import { validatePinCode, validateRequiredText } from '../../utils/validators';

export const OnboardingWizard: React.FC = () => {
  const { saveProfile, saveSettings, settings } = useNexus();
  const [step, setStep] = useState<1 | 2>(1);
  const [familyName, setFamilyName] = useState('');
  const [city, setCity] = useState('');
  const [motto, setMotto] = useState('One Home. One Family. One Connected Life.');
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState<FamilyMember['role']>('Ayah');

  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(settings.theme);
  const [usePin, setUsePin] = useState(false);
  const [pinCode, setPinCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAddMember = () => {
    const err = validateRequiredText(memberName, 'Nama anggota');
    if (err) {
      setError(err);
      return;
    }
    setMembers((prev) => [...prev, { id: createId('mem'), name: memberName.trim(), role: memberRole }]);
    setMemberName('');
    setError(null);
  };

  const handleNextStep = () => {
    const err = validateRequiredText(familyName, 'Nama keluarga', 2);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (usePin) {
      const pinErr = validatePinCode(pinCode);
      if (pinErr) {
        setError(pinErr);
        return;
      }
    }

    const now = new Date().toISOString();
    await saveSettings({
      ...settings,
      theme,
      pinEnabled: usePin,
      pinCode: usePin ? pinCode : '',
    });

    await saveProfile({
      id: 'primary',
      familyName: familyName.trim(),
      city: city.trim(),
      motto: motto.trim(),
      members,
      onboardingCompleted: true,
      createdAt: now,
      updatedAt: now,
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#0A111E] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] shadow-sm p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#EFECE4] dark:border-[#1E2D47]">
          <div>
            <div className="text-xs font-semibold text-[#4B83C3] dark:text-[#6BA4E0]">
              HOME NEXUS · ONE HOME. ONE FAMILY. ONE CONNECTED LIFE.
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2342] dark:text-[#F4F1EA] mt-1">
              Selamat Datang di Pusat Kendali Keluarga
            </h1>
            <p className="text-sm text-[#5A677D] dark:text-slate-400 mt-1">
              Semua data disimpan secara lokal di perangkat Anda melalui IndexedDB tanpa data contoh palsu.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 py-4 text-xs font-semibold">
          <span className={step === 1 ? 'text-[#0F2342] dark:text-[#6BA4E0]' : 'text-[#6F7C91] dark:text-slate-500'}>
            01. Identitas Keluarga
          </span>
          <span className="text-[#C7BFA9]" aria-hidden="true">·</span>
          <span className={step === 2 ? 'text-[#0F2342] dark:text-[#6BA4E0]' : 'text-[#6F7C91] dark:text-slate-500'}>
            02. Tampilan & Keamanan
          </span>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {step === 1 ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ob-family-name" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1.5">
                  Nama Keluarga *
                </label>
                <input
                  id="ob-family-name"
                  type="text"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  placeholder="Contoh: Keluarga Pratama"
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4B83C3]"
                />
              </div>
              <div>
                <label htmlFor="ob-city" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1.5">
                  Kota / Domisili (Opsional)
                </label>
                <input
                  id="ob-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Contoh: Bandung"
                  className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4B83C3]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ob-motto" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1.5">
                Motto Rumah Tangga
              </label>
              <input
                id="ob-motto"
                type="text"
                value={motto}
                onChange={(e) => setMotto(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4B83C3]"
              />
            </div>

            <div className="pt-2 border-t border-[#EFECE4] dark:border-[#1E2D47] space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2342] dark:text-slate-200">
                <Users className="w-4 h-4 text-[#4B83C3]" />
                <span>Anggota Keluarga (Opsional, dapat diubah kapan saja)</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Nama anggota keluarga"
                  aria-label="Nama anggota keluarga"
                  className="flex-1 min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4B83C3]"
                />
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as FamilyMember['role'])}
                  aria-label="Peran anggota keluarga"
                  className="min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
                >
                  <option value="Ayah">Ayah</option>
                  <option value="Ibu">Ibu</option>
                  <option value="Anak">Anak</option>
                  <option value="Kakek/Nenek">Kakek/Nenek</option>
                  <option value="Asisten">Asisten</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddMember}
                  className="min-h-[44px] px-4 rounded-xl bg-[#EEF4FB] dark:bg-[#1B3358] text-[#0F2342] dark:text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#DCE8F7] transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah</span>
                </button>
              </div>

              {members.length > 0 && (
                <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47] rounded-xl border border-[#EFECE4] dark:border-[#1E2D47]">
                  {members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                      <div>
                        <span className="font-medium text-[#0F2342] dark:text-white">{m.name}</span>
                        <span className="text-[#5A677D] dark:text-slate-400"> · {m.role}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMembers((prev) => prev.filter((x) => x.id !== m.id))}
                        aria-label={`Hapus ${m.name}`}
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3">
              <button
                type="button"
                onClick={handleNextStep}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#162D50] transition-colors"
              >
                <span>Lanjutkan</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleComplete} className="space-y-5">
            <div>
              <span className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-2">
                Tema Aplikasi
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'light', label: 'Terang (Cream)' },
                    { id: 'dark', label: 'Gelap (Navy)' },
                    { id: 'system', label: 'Ikuti Sistem' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      theme === opt.id
                        ? 'bg-[#0F2342] border-[#0F2342] text-white dark:bg-[#4B83C3] dark:border-[#4B83C3]'
                        : 'bg-[#FAF8F4] dark:bg-[#0D1627] border-[#D8D1C4] dark:border-[#243452] text-[#0F2342] dark:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#EFECE4] dark:border-[#1E2D47] p-4 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-[#4B83C3]" />
                  <div>
                    <div className="text-sm font-semibold text-[#0F2342] dark:text-white">
                      Kunci PIN Lokal
                    </div>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400">
                      Lindungi akses data keluarga dengan PIN 4–6 digit
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={usePin}
                  onChange={(e) => setUsePin(e.target.checked)}
                  aria-label="Aktifkan kunci PIN lokal"
                  className="w-5 h-5 accent-[#0F2342]"
                />
              </div>

              {usePin && (
                <div>
                  <label htmlFor="ob-pin" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1.5">
                    Masukkan PIN (4–6 angka)
                  </label>
                  <input
                    id="ob-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono tracking-widest text-[#0F2342] dark:text-white"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium text-[#0F2342] dark:text-slate-200"
              >
                Kembali
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#162D50] transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>Mulai Gunakan HOME NEXUS</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
