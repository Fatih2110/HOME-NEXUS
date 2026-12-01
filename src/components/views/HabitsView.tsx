import React, { useMemo, useState } from 'react';
import { Check, Flame, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { HabitItem } from '../../types/nexus';
import { calculateHabitStreak } from '../../utils/calculations';
import { createId, getTodayIsoDate } from '../../utils/formatters';
import { validateRequiredText } from '../../utils/validators';
import { HabitConsistencyChart } from '../ui/Charts';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

const HABIT_CATEGORIES: HabitItem['category'][] = ['Kesehatan', 'Ibadah', 'Belajar', 'Kebersihan', 'Keuangan', 'Keluarga'];

export const HabitsView: React.FC = () => {
  const { habits, habitLogs, profile, saveHabit, deleteHabit, toggleHabitLog, showToast } = useNexus();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HabitItem | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HabitItem['category']>('Kesehatan');
  const [memberName, setMemberName] = useState('');
  const [targetPerWeek, setTargetPerWeek] = useState('7');
  const [formErr, setFormErr] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<HabitItem | null>(null);

  const todayIso = getTodayIsoDate();
  const last7Days = useMemo(() => {
    const now = new Date();
    const list: Array<{ iso: string; dayLabel: string; num: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const iso = getTodayIsoDate(dt);
      const dayLabel = new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(dt);
      list.push({ iso, dayLabel, num: dt.getDate() });
    }
    return list;
  }, []);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCategory('Kesehatan');
    setMemberName(profile?.members[0]?.name || 'Keluarga');
    setTargetPerWeek('7');
    setFormErr('');
    setModalOpen(true);
  };

  const openEdit = (h: HabitItem) => {
    setEditing(h);
    setName(h.name);
    setCategory(h.category);
    setMemberName(h.memberName);
    setTargetPerWeek(String(h.targetPerWeek));
    setFormErr('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nErr = validateRequiredText(name, 'Nama kebiasaan');
    if (nErr) return setFormErr(nErr);
    const mErr = validateRequiredText(memberName, 'Anggota');
    if (mErr) return setFormErr(mErr);

    await saveHabit({
      id: editing?.id || createId('hab'),
      name: name.trim(),
      category,
      memberName: memberName.trim(),
      targetPerWeek: Math.min(7, Math.max(1, Number(targetPerWeek) || 7)),
      createdAt: editing?.createdAt || new Date().toISOString(),
    });
    setModalOpen(false);
    showToast(editing ? 'Kebiasaan diperbarui.' : 'Kebiasaan baru ditambahkan.');
  };

  const chartData = useMemo(() => {
    return habits.map((h) => ({
      name: `${h.name} (${h.memberName})`,
      rate: calculateHabitStreak(habitLogs, h.id, todayIso).completionRate30d,
    }));
  }, [habits, habitLogs, todayIso]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Habit Tracker Keluarga
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Bangun kebiasaan positif harian dan pantau konsistensi selama 30 hari terakhir.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kebiasaan</span>
        </button>
      </div>

      {habits.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="Belum ada kebiasaan yang dipantau"
          description="Mulai lacak kebiasaan baik seperti membaca buku bersama anak, minum air putih cukup, olahraga, atau menabung rutin."
          actionLabel="Tambah Kebiasaan Pertama"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            {habits.map((h) => {
              const stats = calculateHabitStreak(habitLogs, h.id, todayIso);
              return (
                <div
                  key={h.id}
                  className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-4 sm:p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
                        {h.name}
                      </h3>
                      <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-0.5">
                        {h.category} · {h.memberName} · Streak{' '}
                        <span className="font-mono tabular-nums font-semibold text-[#4B83C3]">
                          {stats.currentStreak} hari
                        </span>{' '}
                        · Konsistensi 30h:{' '}
                        <span className="font-mono tabular-nums font-semibold">{stats.completionRate30d}%</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(h)}
                        aria-label={`Edit kebiasaan ${h.name}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5A677D]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(h)}
                        aria-label={`Hapus kebiasaan ${h.name}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-2">
                    {last7Days.map((d) => {
                      const done = habitLogs.some((l) => l.id === `${h.id}_${d.iso}` && l.completed);
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => toggleHabitLog(h.id, d.iso)}
                          aria-label={`${h.name} tanggal ${d.iso} ${done ? 'selesai' : 'belum'}`}
                          className={`min-h-[54px] rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${
                            done
                              ? 'bg-[#0F2342] border-[#0F2342] text-white dark:bg-[#4B83C3] dark:border-[#4B83C3]'
                              : 'bg-[#FAF8F4] dark:bg-[#0D1627] border-[#E6E1D6] dark:border-[#243452] text-[#5A677D] dark:text-slate-400'
                          }`}
                        >
                          <span className="text-[10px] font-medium">{d.dayLabel}</span>
                          {done ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <span className="font-mono text-xs">{d.num}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 h-fit">
            <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white mb-4">
              Statistik Konsistensi (30 Hari)
            </h3>
            <HabitConsistencyChart data={chartData} />
          </aside>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Kebiasaan' : 'Tambah Kebiasaan Positif'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formErr && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {formErr}
            </div>
          )}
          <div>
            <label htmlFor="hab-name" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Nama Kebiasaan *
            </label>
            <input
              id="hab-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Membaca 15 menit sebelum tidur"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="hab-cat" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Kategori
              </label>
              <select
                id="hab-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as HabitItem['category'])}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                {HABIT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="hab-mem" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Anggota *
              </label>
              <input
                id="hab-mem"
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="hab-target" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Target Hari per Minggu (1–7)
            </label>
            <input
              id="hab-target"
              type="number"
              min="1"
              max="7"
              value={targetPerWeek}
              onChange={(e) => setTargetPerWeek(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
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
        message={`Hapus kebiasaan "${deleteTarget?.name || ''}" beserta riwayat check-in nya?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteHabit(deleteTarget.id);
            showToast('Kebiasaan dihapus.');
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
