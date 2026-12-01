import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, HeartPulse, Info, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { ChildHealthRecord, HealthRecordType } from '../../types/nexus';
import { createId, formatDateId, getTodayIsoDate } from '../../utils/formatters';
import { validateIsoDate, validateRequiredText } from '../../utils/validators';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

const HEALTH_TYPES: HealthRecordType[] = ['Imunisasi', 'Pemeriksaan', 'Vitamin', 'Catatan Kesehatan'];

export const ChildHealthView: React.FC = () => {
  const { children, healthRecords, saveHealthRecord, deleteHealthRecord, setActiveMenu, showToast } = useNexus();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('Semua');
  const [childFilter, setChildFilter] = useState('Semua');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ChildHealthRecord | null>(null);
  const [childId, setChildId] = useState('');
  const [type, setType] = useState<HealthRecordType>('Imunisasi');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayIsoDate());
  const [nextReminderDate, setNextReminderDate] = useState('');
  const [providerOrDose, setProviderOrDose] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ChildHealthRecord | null>(null);

  const openAdd = () => {
    setEditing(null);
    setChildId(children[0]?.id || '');
    setType('Imunisasi');
    setTitle('');
    setDate(getTodayIsoDate());
    setNextReminderDate('');
    setProviderOrDose('');
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (rec: ChildHealthRecord) => {
    setEditing(rec);
    setChildId(rec.childId);
    setType(rec.type);
    setTitle(rec.title);
    setDate(rec.date);
    setNextReminderDate(rec.nextReminderDate || '');
    setProviderOrDose(rec.providerOrDose || '');
    setNotes(rec.notes || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childId) return setFormError('Pilih profil anak terlebih dahulu.');
    const tErr = validateRequiredText(title, 'Nama catatan / imunisasi');
    if (tErr) return setFormError(tErr);
    const dErr = validateIsoDate(date, 'Tanggal');
    if (dErr) return setFormError(dErr);

    await saveHealthRecord({
      id: editing?.id || createId('hlth'),
      childId,
      type,
      title: title.trim(),
      date,
      nextReminderDate: nextReminderDate || undefined,
      providerOrDose: providerOrDose.trim() || undefined,
      completed: editing?.completed || false,
      notes: notes.trim() || undefined,
    });
    setModalOpen(false);
    showToast(editing ? 'Catatan kesehatan diperbarui.' : 'Catatan kesehatan disimpan.');
  };

  const filtered = useMemo(() => {
    return healthRecords
      .filter((r) => {
        if (childFilter !== 'Semua' && r.childId !== childFilter) return false;
        if (typeFilter !== 'Semua' && r.type !== typeFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return r.title.toLowerCase().includes(q) || (r.notes || '').toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [healthRecords, childFilter, typeFilter, search]);

  const getChildName = (id: string) => children.find((c) => c.id === id)?.name || 'Anak';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Kesehatan Anak & Jadwal Imunisasi
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Jadwal imunisasi, kunjungan pemeriksaan, pemberian vitamin, dan catatan kesehatan anak.
          </p>
        </div>
        {children.length > 0 && (
          <button
            type="button"
            onClick={openAdd}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Catatan</span>
          </button>
        )}
      </div>

      {/* Explicit non-diagnostic disclaimer */}
      <div className="rounded-2xl bg-[#EEF4FB] dark:bg-[#16233B] border border-[#D4E2F4] dark:border-[#243452] p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#4B83C3] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-[#1E365C] dark:text-slate-300 leading-relaxed">
          Modul ini hanya berfungsi sebagai buku catatan dan pengingat keluarga, bukan alat diagnosis medis.
          Selalu konsultasikan keluhan kesehatan atau jadwal imunisasi anak kepada dokter anak atau tenaga kesehatan resmi.
        </p>
      </div>

      {children.length === 0 ? (
        <EmptyState
          icon={HeartPulse}
          title="Tambahkan Profil Anak Terlebih Dahulu"
          description="Untuk mencatat imunisasi, vitamin, dan jadwal pemeriksaan anak, silakan buat profil anak terlebih dahulu."
          actionLabel="Buka Perkembangan Anak"
          onAction={() => setActiveMenu('perkembangan-anak')}
        />
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6F7C91] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari imunisasi, vitamin, atau catatan..."
                aria-label="Cari catatan kesehatan anak"
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
              />
            </div>
            <select
              value={childFilter}
              onChange={(e) => setChildFilter(e.target.value)}
              aria-label="Filter anak"
              className="min-h-[44px] px-3.5 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
            >
              <option value="Semua">Semua Anak</option>
              {children.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter jenis catatan kesehatan"
              className="min-h-[44px] px-3.5 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
            >
              <option value="Semua">Semua Jenis</option>
              {HEALTH_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={HeartPulse}
              title="Belum ada catatan kesehatan anak"
              description="Catat jadwal imunisasi, pemeriksaan rutin, pemberian vitamin, dan pengingat berikutnya."
              actionLabel="Tambah Catatan Pertama"
              onAction={openAdd}
            />
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
              {filtered.map((rec) => (
                <div key={rec.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => saveHealthRecord({ ...rec, completed: !rec.completed })}
                      aria-label={rec.completed ? `Tandai ${rec.title} belum selesai` : `Tandai ${rec.title} selesai`}
                      className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl shrink-0"
                    >
                      {rec.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#9AA6B8]" />
                      )}
                    </button>
                    <div className="min-w-0 pt-1">
                      <div className="text-sm font-semibold text-[#0F2342] dark:text-white">
                        {rec.title}
                      </div>
                      <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-0.5">
                        {getChildName(rec.childId)} · {rec.type} · {formatDateId(rec.date)}
                        {rec.providerOrDose ? ` · ${rec.providerOrDose}` : ''}
                        {rec.nextReminderDate ? ` · Pengingat: ${formatDateId(rec.nextReminderDate)}` : ''}
                      </div>
                      {rec.notes && <p className="text-xs text-[#6F7C91] dark:text-slate-400 mt-1">{rec.notes}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(rec)}
                      aria-label={`Edit ${rec.title}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A677D] hover:bg-[#FAF8F4] dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rec)}
                      aria-label={`Hapus ${rec.title}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Catatan Kesehatan' : 'Tambah Catatan Kesehatan'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="h-child" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Anak *
              </label>
              <select
                id="h-child"
                value={childId}
                onChange={(e) => setChildId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                {children.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="h-type" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Jenis
              </label>
              <select
                id="h-type"
                value={type}
                onChange={(e) => setType(e.target.value as HealthRecordType)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                {HEALTH_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="h-title" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Judul / Nama Imunisasi atau Vitamin *
            </label>
            <input
              id="h-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Imunisasi DPT-HB-Hib 2 / Vitamin A"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="h-date" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Tanggal *
              </label>
              <input
                id="h-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="h-next" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Pengingat Berikutnya (Opsional)
              </label>
              <input
                id="h-next"
                type="date"
                value={nextReminderDate}
                onChange={(e) => setNextReminderDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="h-prov" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Klinik / Dokter / Dosis (Opsional)
            </label>
            <input
              id="h-prov"
              type="text"
              value={providerOrDose}
              onChange={(e) => setProviderOrDose(e.target.value)}
              placeholder="Contoh: Posyandu Melati / 1x sehari"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="h-notes" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Catatan Orang Tua
            </label>
            <textarea
              id="h-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] p-3 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
              Batal
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        message={`Hapus catatan kesehatan "${deleteTarget?.title || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteHealthRecord(deleteTarget.id);
            showToast('Catatan kesehatan dihapus.');
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
