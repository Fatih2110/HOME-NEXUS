import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { Modal } from './Modal';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return compact ? null : (
      <div className="text-xs text-[#3D6A9E] dark:text-[#6BA4E0] font-medium">
        Aplikasi sudah terpasang di perangkat ini.
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          compact
            ? 'min-h-[40px] w-full flex items-center justify-center gap-2 rounded-xl bg-[#4B83C3] px-3 py-2 text-xs font-semibold text-white hover:bg-[#3D6A9E] transition-colors whitespace-nowrap'
            : 'min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] px-4 py-2 text-sm font-semibold text-white hover:bg-[#162D50] dark:hover:bg-[#5E94D1] transition-colors whitespace-nowrap'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Pasang Aplikasi</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={
          compact
            ? 'min-h-[40px] w-full flex items-center justify-center gap-2 rounded-xl border border-[#DCE6F2] dark:border-[#243452] px-3 py-2 text-xs font-medium text-[#0F2342] dark:text-slate-200 hover:bg-[#EEF4FB] dark:hover:bg-slate-800 transition-colors whitespace-nowrap'
            : 'min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCE6F2] dark:border-[#243452] px-4 py-2 text-sm font-medium text-[#0F2342] dark:text-slate-200 hover:bg-[#EEF4FB] dark:hover:bg-slate-800 transition-colors whitespace-nowrap'
        }
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>{isIOS ? 'Panduan Pasang iOS' : 'Cara Pasang ke Layar Utama'}</span>
      </button>

      <Modal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        title="Pasang HOME NEXUS ke Layar Utama"
        subtitle="Gunakan sebagai aplikasi mandiri di HP atau tablet"
      >
        <div className="space-y-4 text-sm text-[#344259] dark:text-slate-300 leading-relaxed">
          {isIOS ? (
            <ol className="list-decimal pl-5 space-y-2">
              <li>Buka aplikasi ini di browser <strong>Safari</strong>.</li>
              <li>Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah/atas Safari.</li>
              <li>Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.</li>
              <li>Ketuk <strong>Tambah</strong> untuk menampilkan ikon HOME NEXUS.</li>
            </ol>
          ) : (
            <ol className="list-decimal pl-5 space-y-2">
              <li>Buka aplikasi ini melalui <strong>Google Chrome</strong> di Android atau Desktop.</li>
              <li>Ketuk ikon menu titik tiga di pojok kanan atas Chrome (atau ikon install di bilah alamat).</li>
              <li>Pilih <strong>Tambahkan ke Layar Utama / Install App</strong>.</li>
              <li>Aset utama di-cache untuk akses offline, dan seluruh data keluarga tersimpan aman secara lokal di perangkat Anda melalui IndexedDB.</li>
            </ol>
          )}
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold"
            >
              Mengerti
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
