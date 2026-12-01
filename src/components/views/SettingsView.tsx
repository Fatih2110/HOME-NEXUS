import React, { useRef, useState } from 'react';
import { Bell, Download, Lock, Plus, Shield, Trash2, Upload, UserPlus } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { FamilyMember } from '../../types/nexus';
import { downloadTextFile, validateBackupPayload } from '../../utils/exporters';
import { createId } from '../../utils/formatters';
import { validatePinCode, validateRequiredText } from '../../utils/validators';
import { ConfirmModal } from '../ui/ConfirmModal';
import { PWAInstallButton } from '../ui/PWAInstallButton';

export const SettingsView: React.FC = () => {
  const {
    profile,
    settings,
    saveProfile,
    saveSettings,
    exportBackup,
    restoreBackup,
    resetAllData,
    lockApp,
    showToast,
  } = useNexus();

  const [familyName, setFamilyName] = useState(profile?.familyName || '');
  const [city, setCity] = useState(profile?.city || '');
  const [motto, setMotto] = useState(profile?.motto || '');
  const [members, setMembers] = useState<FamilyMember[]>(profile?.members || []);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<FamilyMember['role']>('Anak');
  const [profileErr, setProfileErr] = useState('');

  const [pinEnabled, setPinEnabled] = useState(settings.pinEnabled);
  const [pinCode, setPinCode] = useState(settings.pinCode);
  const [pinErr, setPinErr] = useState('');

  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateRequiredText(familyName, 'Nama keluarga', 2);
    if (err) return setProfileErr(err);
    setProfileErr('');
    const now = new Date().toISOString();
    await saveProfile({
      id: 'primary',
      familyName: familyName.trim(),
      city: city.trim(),
      motto: motto.trim(),
      members,
      onboardingCompleted: true,
      createdAt: profile?.createdAt || now,
      updatedAt: now,
    });
    showToast('Profil keluarga disimpan.');
  };

  const handleAddMember = () => {
    const err = validateRequiredText(newMemberName, 'Nama anggota');
    if (err) {
      setProfileErr(err);
      return;
    }
    setMembers((prev) => [...prev, { id: createId('mem'), name: newMemberName.trim(), role: newMemberRole }]);
    setNewMemberName('');
    setProfileErr('');
  };

  const handleSaveSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinEnabled) {
      const err = validatePinCode(pinCode);
      if (err) return setPinErr(err);
    }
    setPinErr('');
    await saveSettings({
      ...settings,
      pinEnabled,
      pinCode: pinEnabled ? pinCode : '',
    });
    showToast('Pengaturan PIN keamanan diperbarui.');
  };

  const handleNotificationToggle = async () => {
    if (!settings.notificationsEnabled && typeof Notification !== 'undefined') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        showToast('Izin notifikasi browser belum diberikan.', 'error');
        return;
      }
    }
    await saveSettings({
      ...settings,
      notificationsEnabled: !settings.notificationsEnabled,
    });
    showToast(
      !settings.notificationsEnabled ? 'Pengingat notifikasi diaktifkan.' : 'Notifikasi dinonaktifkan.'
    );
  };

  const handleDownloadBackup = async () => {
    const payload = await exportBackup();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      `HOME_NEXUS_Backup_${dateStamp}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    showToast('Backup JSON berhasil diunduh.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!validateBackupPayload(parsed)) {
        showToast('File JSON bukan format backup HOME NEXUS yang valid.', 'error');
        return;
      }
      await restoreBackup(parsed);
    } catch {
      showToast('Gagal membaca file backup JSON.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
          Pengaturan Aplikasi & Keluarga
        </h2>
        <p className="text-sm text-[#5A677D] dark:text-slate-400">
          Kelola profil keluarga, keamanan PIN, tema, backup JSON, dan instalasi PWA.
        </p>
      </div>

      {/* Profil Keluarga */}
      <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6">
        <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white mb-4">
          Profil Keluarga & Anggota
        </h3>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          {profileErr && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {profileErr}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="set-fname" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Nama Keluarga *
              </label>
              <input
                id="set-fname"
                type="text"
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="set-city" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Kota
              </label>
              <input
                id="set-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="set-motto" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Motto Keluarga
            </label>
            <input
              id="set-motto"
              type="text"
              value={motto}
              onChange={(e) => setMotto(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="text-xs font-semibold text-[#0F2342] dark:text-slate-200">Anggota Keluarga</div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder="Tambah anggota baru"
                aria-label="Tambah anggota keluarga"
                className="flex-1 min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
              />
              <select
                value={newMemberRole}
                onChange={(e) => setNewMemberRole(e.target.value as FamilyMember['role'])}
                aria-label="Peran anggota"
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
                className="min-h-[44px] px-4 rounded-xl bg-[#EEF4FB] dark:bg-[#1B3358] text-[#0F2342] dark:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" />
                <span>Tambah</span>
              </button>
            </div>
            {members.length > 0 && (
              <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47] rounded-xl border border-[#EFECE4] dark:border-[#1E2D47]">
                {members.map((m) => (
                  <div key={m.id} className="flex items-center justify-between px-3.5 py-2 text-sm">
                    <span>
                      <strong className="text-[#0F2342] dark:text-white">{m.name}</strong> ·{' '}
                      <span className="text-[#5A677D] dark:text-slate-400">{m.role}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setMembers((prev) => prev.filter((x) => x.id !== m.id))}
                      aria-label={`Hapus ${m.name}`}
                      className="p-1.5 text-red-600 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan Profil
            </button>
          </div>
        </form>
      </section>

      {/* Tema & Mata Uang & Notifikasi */}
      <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6 space-y-5">
        <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
          Tema, Mata Uang & Notifikasi
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-2">
              Mode Tampilan
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'light', label: 'Terang' },
                  { id: 'dark', label: 'Gelap' },
                  { id: 'system', label: 'Sistem' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => saveSettings({ ...settings, theme: t.id })}
                  className={`min-h-[42px] rounded-xl border text-xs font-semibold ${
                    settings.theme === t.id
                      ? 'bg-[#0F2342] border-[#0F2342] text-white dark:bg-[#4B83C3] dark:border-[#4B83C3]'
                      : 'bg-[#FAF8F4] dark:bg-[#0D1627] border-[#D8D1C4] dark:border-[#243452]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="set-curr" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-2">
              Mata Uang
            </label>
            <select
              id="set-curr"
              value={settings.currency}
              onChange={(e) => saveSettings({ ...settings, currency: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
            >
              <option value="IDR">IDR (Rupiah Indonesia)</option>
              <option value="USD">USD (Dolar AS)</option>
              <option value="SGD">SGD (Dolar Singapura)</option>
              <option value="MYR">MYR (Ringgit Malaysia)</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#EFECE4] dark:border-[#1E2D47]">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-[#4B83C3]" />
            <div>
              <div className="text-sm font-semibold text-[#0F2342] dark:text-white">Notifikasi Pengingat Lokal</div>
              <div className="text-xs text-[#5A677D] dark:text-slate-400">
                Aktifkan izin notifikasi browser saat aplikasi dibuka.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleNotificationToggle}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold ${
              settings.notificationsEnabled
                ? 'bg-emerald-600 text-white'
                : 'border border-[#D8D1C4] dark:border-[#243452] text-[#0F2342] dark:text-slate-200'
            }`}
          >
            {settings.notificationsEnabled ? 'Aktif' : 'Aktifkan'}
          </button>
        </div>
      </section>

      {/* PIN Keamanan */}
      <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-4 h-4 text-[#4B83C3]" />
          <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
            Keamanan PIN Lokal
          </h3>
        </div>
        <form onSubmit={handleSaveSecurity} className="space-y-4">
          {pinErr && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {pinErr}
            </div>
          )}
          <label className="flex items-center gap-2.5 text-sm font-medium text-[#0F2342] dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={pinEnabled}
              onChange={(e) => setPinEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#0F2342]"
            />
            <span>Kunci HOME NEXUS dengan PIN saat dibuka</span>
          </label>
          {pinEnabled && (
            <div className="max-w-xs">
              <label htmlFor="set-pin" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                PIN (4–6 digit angka)
              </label>
              <input
                id="set-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono tracking-widest text-[#0F2342] dark:text-white"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2.5">
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan Keamanan
            </button>
            {settings.pinEnabled && settings.pinCode && (
              <button
                type="button"
                onClick={lockApp}
                className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium inline-flex items-center gap-1.5"
              >
                <Lock className="w-4 h-4" />
                <span>Kunci Sekarang</span>
              </button>
            )}
          </div>
        </form>
      </section>

      {/* PWA & Backup / Restore */}
      <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
            Instalasi PWA & Backup Data IndexedDB
          </h3>
          <p className="text-xs text-[#5A677D] dark:text-slate-400 mt-1 leading-relaxed">
            Aset utama aplikasi di-cache untuk akses offline dan semua catatan tersimpan lokal di browser.
            Lakukan backup JSON secara berkala sebelum mengganti perangkat atau membersihkan data browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton />
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-semibold text-[#0F2342] dark:text-white inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#4B83C3]" />
            <span>Backup JSON</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-semibold text-[#0F2342] dark:text-white inline-flex items-center gap-2"
          >
            <Upload className="w-4 h-4 text-[#4B83C3]" />
            <span>Restore JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestoreFile}
            className="hidden"
          />
        </div>

        <div className="pt-4 border-t border-[#EFECE4] dark:border-[#1E2D47] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#5A677D] dark:text-slate-400">
            Hapus permanen seluruh data lokal pada perangkat ini untuk memulai ulang dari awal.
          </div>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4 rotate-45" />
            <span>Reset Semua Data</span>
          </button>
        </div>
      </section>

      <ConfirmModal
        open={confirmReset}
        title="Hapus Semua Data Lokal?"
        message="Tindakan ini akan menghapus seluruh data keluarga dari IndexedDB secara permanen. Pastikan Anda sudah mengunduh Backup JSON terlebih dahulu."
        confirmLabel="Ya, Hapus Semua"
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          await resetAllData();
          setConfirmReset(false);
        }}
      />
    </div>
  );
};
