import React, { useMemo, useState } from 'react';
import { Camera, ImagePlus, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { TimelineMoment } from '../../types/nexus';
import { createId, formatDateId, getTodayIsoDate } from '../../utils/formatters';
import { validateIsoDate, validateRequiredText } from '../../utils/validators';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const maxW = 1000;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas tidak tersedia.'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const TimelineView: React.FC = () => {
  const { timeline, saveTimelineMoment, deleteTimelineMoment, showToast } = useNexus();
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('Semua');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TimelineMoment | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayIsoDate());
  const [memberNames, setMemberNames] = useState('');
  const [description, setDescription] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [formErr, setFormErr] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TimelineMoment | null>(null);

  const years = useMemo(() => {
    const set = new Set(timeline.map((t) => t.date.slice(0, 4)).filter(Boolean));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [timeline]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setDate(getTodayIsoDate());
    setMemberNames('');
    setDescription('');
    setPhotoDataUrl('');
    setFormErr('');
    setModalOpen(true);
  };

  const openEdit = (m: TimelineMoment) => {
    setEditing(m);
    setTitle(m.title);
    setDate(m.date);
    setMemberNames(m.memberNames || '');
    setDescription(m.description);
    setPhotoDataUrl(m.photoDataUrl || '');
    setFormErr('');
    setModalOpen(true);
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setPhotoDataUrl(dataUrl);
      setFormErr('');
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Gagal memproses foto.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const tErr = validateRequiredText(title, 'Judul momen');
    if (tErr) return setFormErr(tErr);
    const dErr = validateIsoDate(date, 'Tanggal momen');
    if (dErr) return setFormErr(dErr);
    const descErr = validateRequiredText(description, 'Cerita momen');
    if (descErr) return setFormErr(descErr);

    await saveTimelineMoment({
      id: editing?.id || createId('mom'),
      title: title.trim(),
      date,
      memberNames: memberNames.trim() || undefined,
      description: description.trim(),
      photoDataUrl: photoDataUrl || undefined,
      createdAt: editing?.createdAt || new Date().toISOString(),
    });
    setModalOpen(false);
    showToast(editing ? 'Momen keluarga diperbarui.' : 'Momen ditambahkan ke Family Timeline.');
  };

  const filtered = useMemo(() => {
    return timeline
      .filter((m) => {
        if (yearFilter !== 'Semua' && !m.date.startsWith(yearFilter)) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            m.title.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q) ||
            (m.memberNames || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [timeline, yearFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Family Timeline & Dokumentasi Foto
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Abadikan momen berharga dan foto keluarga secara kronologis di perangkat Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Momen</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6F7C91] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari momen atau anggota keluarga..."
            aria-label="Cari family timeline"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
          />
        </div>
        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          aria-label="Filter tahun momen"
          className="min-h-[44px] px-3.5 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
        >
          <option value="Semua">Semua Tahun</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Camera}
          title="Belum ada dokumentasi di Family Timeline"
          description="Simpan foto dan cerita momen penting keluarga berdasarkan tanggal sebagai arsip kenangan bersama."
          actionLabel="Tambah Momen Pertama"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((m) => (
            <article
              key={m.id}
              className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] overflow-hidden flex flex-col"
            >
              {m.photoDataUrl ? (
                <div className="aspect-[16/10] bg-[#FAF8F4] dark:bg-[#0D1627] overflow-hidden">
                  <img
                    src={m.photoDataUrl}
                    alt={m.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-24 bg-[#EEF4FB] dark:bg-[#16233B] flex items-center justify-center text-[#4B83C3]">
                  <Camera className="w-7 h-7 opacity-60" />
                </div>
              )}

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs text-[#5A677D] dark:text-slate-400">
                    {formatDateId(m.date)}
                    {m.memberNames ? ` · ${m.memberNames}` : ''}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F2342] dark:text-white mt-1">
                    {m.title}
                  </h3>
                  <p className="text-sm text-[#344259] dark:text-slate-300 mt-1.5 leading-relaxed whitespace-pre-line">
                    {m.description}
                  </p>
                </div>
                <div className="flex justify-end gap-1 pt-2 border-t border-[#EFECE4] dark:border-[#1E2D47]">
                  <button
                    type="button"
                    onClick={() => openEdit(m)}
                    aria-label={`Edit momen ${m.title}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#5A677D]"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(m)}
                    aria-label={`Hapus momen ${m.title}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Momen Keluarga' : 'Tambah Momen Keluarga'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formErr && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {formErr}
            </div>
          )}
          <div>
            <label htmlFor="mom-title" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Judul Momen *
            </label>
            <input
              id="mom-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Langkah Pertama Adik / Ulang Tahun Ibu"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="mom-date" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Tanggal *
              </label>
              <input
                id="mom-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="mom-mem" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Anggota Terlibat (Opsional)
              </label>
              <input
                id="mom-mem"
                type="text"
                value={memberNames}
                onChange={(e) => setMemberNames(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Foto Momen (Opsional, disimpan lokal terkompresi)
            </label>
            <label className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#4B83C3] bg-[#EEF4FB]/50 dark:bg-[#16233B] px-4 py-3 text-xs font-semibold text-[#0F2342] dark:text-slate-200 cursor-pointer">
              <ImagePlus className="w-4 h-4 text-[#4B83C3]" />
              <span>{photoDataUrl ? 'Ganti Foto Terpilih' : 'Pilih Foto dari Perangkat'}</span>
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
            </label>
            {photoDataUrl && (
              <div className="mt-2 relative rounded-xl overflow-hidden h-36 bg-[#FAF8F4]">
                <img src={photoDataUrl} alt="Pratinjau momen" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl('')}
                  className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-black/70 text-white text-xs"
                >
                  Hapus Foto
                </button>
              </div>
            )}
          </div>
          <div>
            <label htmlFor="mom-desc" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Cerita / Deskripsi *
            </label>
            <textarea
              id="mom-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] p-3 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
              Batal
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan Momen
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        message={`Hapus momen "${deleteTarget?.title || ''}" dari Family Timeline?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteTimelineMoment(deleteTarget.id);
            showToast('Momen dihapus.');
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
