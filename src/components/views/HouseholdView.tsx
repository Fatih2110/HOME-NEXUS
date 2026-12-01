import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, History, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { HouseholdTask, TaskCategory, TaskFrequency } from '../../types/nexus';
import { createId, formatDateId, getTodayIsoDate } from '../../utils/formatters';
import { validateIsoDate, validateRequiredText } from '../../utils/validators';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

const TASK_CATEGORIES: TaskCategory[] = ['Kebersihan', 'Mencuci', 'Memasak', 'Perawatan', 'Belanja', 'Lainnya'];
const FREQUENCIES: TaskFrequency[] = ['Sekali', 'Harian', 'Mingguan', 'Bulanan'];

export const HouseholdView: React.FC = () => {
  const { tasks, taskLogs, profile, saveTask, toggleTaskCompletion, deleteTask, showToast } = useNexus();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [showHistory, setShowHistory] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HouseholdTask | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Kebersihan');
  const [assignee, setAssignee] = useState('');
  const [dueDate, setDueDate] = useState(getTodayIsoDate());
  const [dueTime, setDueTime] = useState('');
  const [frequency, setFrequency] = useState<TaskFrequency>('Harian');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<HouseholdTask | null>(null);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCategory('Kebersihan');
    setAssignee(profile?.members[0]?.name || '');
    setDueDate(getTodayIsoDate());
    setDueTime('');
    setFrequency('Harian');
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (t: HouseholdTask) => {
    setEditing(t);
    setTitle(t.title);
    setCategory(t.category);
    setAssignee(t.assignee);
    setDueDate(t.dueDate);
    setDueTime(t.dueTime || '');
    setFrequency(t.frequency);
    setNotes(t.notes || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const tErr = validateRequiredText(title, 'Nama pekerjaan');
    if (tErr) return setFormError(tErr);
    const aErr = validateRequiredText(assignee, 'Penanggung jawab');
    if (aErr) return setFormError(aErr);
    const dErr = validateIsoDate(dueDate, 'Tanggal jadwal');
    if (dErr) return setFormError(dErr);

    const payload: HouseholdTask = {
      id: editing?.id || createId('task'),
      title: title.trim(),
      category,
      assignee: assignee.trim(),
      dueDate,
      dueTime: dueTime.trim() || undefined,
      frequency,
      completed: editing?.completed || false,
      completedAt: editing?.completedAt,
      notes: notes.trim() || undefined,
      createdAt: editing?.createdAt || new Date().toISOString(),
    };
    await saveTask(payload);
    setModalOpen(false);
    showToast(editing ? 'Pekerjaan rumah diperbarui.' : 'Pekerjaan rumah ditambahkan.');
  };

  const filtered = useMemo(() => {
    return tasks
      .filter((t) => {
        if (categoryFilter !== 'Semua' && t.category !== categoryFilter) return false;
        if (statusFilter === 'pending' && t.completed) return false;
        if (statusFilter === 'done' && !t.completed) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            t.title.toLowerCase().includes(q) ||
            t.assignee.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed) || a.dueDate.localeCompare(b.dueDate));
  }, [tasks, categoryFilter, statusFilter, search]);

  const sortedLogs = useMemo(
    () => [...taskLogs].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 30),
    [taskLogs]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Jadwal & Aktivitas Rumah Tangga
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Kelola tugas membersihkan rumah, mencuci, memasak, dan penanggung jawabnya.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm font-medium text-[#0F2342] dark:text-slate-200 inline-flex items-center gap-2 whitespace-nowrap"
          >
            <History className="w-4 h-4" />
            <span>{showHistory ? 'Lihat Daftar Tugas' : `Riwayat (${taskLogs.length})`}</span>
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#162D50] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Tugas</span>
          </button>
        </div>
      </div>

      {!showHistory ? (
        <>
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6F7C91] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari tugas atau penanggung jawab..."
                aria-label="Cari tugas rumah tangga"
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter kategori tugas"
              className="min-h-[44px] px-3.5 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
            >
              <option value="Semua">Semua Kategori</option>
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFECE4] dark:bg-[#16233B]">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'pending', label: 'Belum' },
                  { id: 'done', label: 'Selesai' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-white dark:bg-[#0F2342] text-[#0F2342] dark:text-white shadow-xs'
                      : 'text-[#5A677D] dark:text-slate-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="Belum ada jadwal pekerjaan rumah"
              description="Buat daftar tugas membersihkan rumah, mencuci, atau memasak agar pembagian peran keluarga lebih teratur."
              actionLabel="Tambah Tugas Pertama"
              onAction={openAdd}
            />
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
              {filtered.map((task) => (
                <div
                  key={task.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleTaskCompletion(task)}
                      aria-label={task.completed ? `Tandai ${task.title} belum selesai` : `Selesaikan ${task.title}`}
                      className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl hover:bg-[#FAF8F4] dark:hover:bg-[#16233B] shrink-0"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#9AA6B8]" />
                      )}
                    </button>
                    <div className="min-w-0 pt-1">
                      <div
                        className={`text-sm font-semibold ${
                          task.completed
                            ? 'line-through text-[#7B879B] dark:text-slate-500'
                            : 'text-[#0F2342] dark:text-white'
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-0.5">
                        {task.category} · PJ: {task.assignee} · {formatDateId(task.dueDate)}
                        {task.dueTime ? ` (${task.dueTime})` : ''} · {task.frequency}
                      </div>
                      {task.notes && (
                        <p className="text-xs text-[#6F7C91] dark:text-slate-400 mt-1">{task.notes}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(task)}
                      aria-label={`Edit ${task.title}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A677D] hover:text-[#0F2342] hover:bg-[#FAF8F4] dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(task)}
                      aria-label={`Hapus ${task.title}`}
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
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5">
          <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white mb-4">
            Riwayat Penyelesaian Aktivitas
          </h3>
          {sortedLogs.length === 0 ? (
            <p className="text-sm text-[#5A677D] dark:text-slate-400">
              Belum ada aktivitas yang diselesaikan.
            </p>
          ) : (
            <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
              {sortedLogs.map((log) => (
                <div key={log.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <div className="font-medium text-[#0F2342] dark:text-white">{log.taskTitle}</div>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400">
                      {log.category} · Diselesaikan oleh {log.completedBy}
                    </div>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#5A677D] dark:text-slate-400 shrink-0">
                    {new Date(log.completedAt).toLocaleString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Pekerjaan Rumah' : 'Tambah Pekerjaan Rumah'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}
          <div>
            <label htmlFor="task-title" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Nama Pekerjaan *
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Membersihkan ruang tamu & menyapu"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-cat" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Kategori
              </label>
              <select
                id="task-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                {TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-assignee" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Penanggung Jawab *
              </label>
              <input
                id="task-assignee"
                type="text"
                list="family-member-list"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="Nama penanggung jawab"
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
              />
              <datalist id="family-member-list">
                {profile?.members.map((m) => (
                  <option key={m.id} value={m.name} />
                ))}
              </datalist>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="task-date" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Tanggal *
              </label>
              <input
                id="task-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="task-time" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Jam (Opsional)
              </label>
              <input
                id="task-time"
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="task-freq" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Frekuensi
              </label>
              <select
                id="task-freq"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as TaskFrequency)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                {FREQUENCIES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="task-notes" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Catatan (Opsional)
            </label>
            <textarea
              id="task-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] p-3 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium text-[#0F2342] dark:text-slate-200"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold"
            >
              Simpan Tugas
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        message={`Hapus pekerjaan rumah "${deleteTarget?.title || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteTask(deleteTarget.id);
            showToast('Pekerjaan rumah dihapus.');
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
