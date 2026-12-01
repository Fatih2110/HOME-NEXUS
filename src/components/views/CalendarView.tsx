import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { CalendarEvent, EventCategory } from '../../types/nexus';
import { createId, formatDateId, getTodayIsoDate } from '../../utils/formatters';
import { validateIsoDate, validateRequiredText } from '../../utils/validators';
import { ConfirmModal } from '../ui/ConfirmModal';
import { Modal } from '../ui/Modal';

const EVENT_CATEGORIES: EventCategory[] = ['Keluarga', 'Anak', 'Rumah Tangga', 'Keuangan', 'Kesehatan', 'Lainnya'];
const DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

interface UnifiedAgendaItem {
  id: string;
  title: string;
  date: string;
  time?: string;
  source: 'Agenda' | 'Pekerjaan Rumah' | 'Kesehatan Anak' | 'Tagihan Cicilan';
  category: string;
  rawEvent?: CalendarEvent;
}

export const CalendarView: React.FC = () => {
  const { events, tasks, healthRecords, installments, profile, saveEvent, deleteEvent, showToast } = useNexus();
  const [viewMode, setViewMode] = useState<'monthly' | 'weekly' | 'daily'>('monthly');
  const [selectedDate, setSelectedDate] = useState(getTodayIsoDate());
  const [cursorMonth, setCursorMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(selectedDate);
  const [startTime, setStartTime] = useState('');
  const [category, setCategory] = useState<EventCategory>('Keluarga');
  const [memberName, setMemberName] = useState('');
  const [description, setDescription] = useState('');
  const [formErr, setFormErr] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);

  const unifiedItems = useMemo(() => {
    const list: UnifiedAgendaItem[] = [];
    for (const ev of events) {
      list.push({
        id: ev.id,
        title: ev.title,
        date: ev.date,
        time: ev.startTime,
        source: 'Agenda',
        category: ev.category,
        rawEvent: ev,
      });
    }
    for (const t of tasks) {
      list.push({
        id: `t_${t.id}`,
        title: t.title,
        date: t.dueDate,
        time: t.dueTime,
        source: 'Pekerjaan Rumah',
        category: t.category,
      });
    }
    for (const h of healthRecords) {
      const targetDate = h.nextReminderDate || h.date;
      list.push({
        id: `h_${h.id}`,
        title: `${h.type}: ${h.title}`,
        date: targetDate,
        source: 'Kesehatan Anak',
        category: h.type,
      });
    }
    for (const i of installments) {
      if (i.status === 'Aktif') {
        list.push({
          id: `i_${i.id}`,
          title: `Jatuh tempo ${i.name}`,
          date: i.nextDueDate,
          source: 'Tagihan Cicilan',
          category: 'Keuangan',
        });
      }
    }
    return list;
  }, [events, tasks, healthRecords, installments]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, UnifiedAgendaItem[]>();
    for (const item of unifiedItems) {
      const arr = map.get(item.date) || [];
      arr.push(item);
      map.set(item.date, arr);
    }
    return map;
  }, [unifiedItems]);

  const monthGridDays = useMemo(() => {
    const year = cursorMonth.getFullYear();
    const month = cursorMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ iso: null, day: null });
    for (let d = 1; d <= totalDays; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [cursorMonth]);

  const weekDays = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const base = new Date(y, m - 1, d);
    const sundayOffset = base.getDay();
    const arr: Array<{ iso: string; label: string }> = [];
    for (let i = 0; i < 7; i++) {
      const dt = new Date(y, m - 1, d - sundayOffset + i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
        dt.getDate()
      ).padStart(2, '0')}`;
      arr.push({ iso, label: `${DAYS_ID[dt.getDay()]} ${dt.getDate()}` });
    }
    return arr;
  }, [selectedDate]);

  const openAdd = (targetDate = selectedDate) => {
    setEditing(null);
    setTitle('');
    setDate(targetDate);
    setStartTime('');
    setCategory('Keluarga');
    setMemberName(profile?.members[0]?.name || '');
    setDescription('');
    setFormErr('');
    setModalOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditing(ev);
    setTitle(ev.title);
    setDate(ev.date);
    setStartTime(ev.startTime || '');
    setCategory(ev.category);
    setMemberName(ev.memberName || '');
    setDescription(ev.description || '');
    setFormErr('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const tErr = validateRequiredText(title, 'Judul agenda');
    if (tErr) return setFormErr(tErr);
    const dErr = validateIsoDate(date, 'Tanggal');
    if (dErr) return setFormErr(dErr);

    await saveEvent({
      id: editing?.id || createId('evt'),
      title: title.trim(),
      date,
      startTime: startTime || undefined,
      category,
      memberName: memberName.trim() || undefined,
      description: description.trim() || undefined,
    });
    setModalOpen(false);
    showToast(editing ? 'Agenda diperbarui.' : 'Agenda ditambahkan ke kalender.');
  };

  const selectedDayItems = itemsByDate.get(selectedDate) || [];
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(cursorMonth);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Kalender Keluarga Terpadu
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Menggabungkan agenda keluarga, jadwal anak, pekerjaan rumah, dan jatuh tempo tagihan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openAdd(selectedDate)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Agenda</span>
        </button>
      </div>

      {/* Mode Switcher & Month Nav */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFECE4] dark:bg-[#16233B] self-start">
          {(
            [
              { id: 'monthly', label: 'Bulanan' },
              { id: 'weekly', label: 'Mingguan' },
              { id: 'daily', label: 'Harian' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                viewMode === m.id
                  ? 'bg-white dark:bg-[#0F2342] text-[#0F2342] dark:text-white'
                  : 'text-[#5A677D] dark:text-slate-400'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCursorMonth(new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() - 1, 1))}
            aria-label="Bulan sebelumnya"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-[#0F2342] dark:text-white min-w-[140px] text-center capitalize">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => setCursorMonth(new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() + 1, 1))}
            aria-label="Bulan berikutnya"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-4 sm:p-5">
          {viewMode === 'monthly' && (
            <div>
              <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-semibold text-[#5A677D] dark:text-slate-400">
                {DAYS_ID.map((d) => (
                  <div key={d} className="py-1.5">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {monthGridDays.map((cell, idx) => {
                  if (!cell.iso || !cell.day) return <div key={`e_${idx}`} className="h-14 sm:h-20" />;
                  const dayItems = itemsByDate.get(cell.iso) || [];
                  const isSelected = selectedDate === cell.iso;
                  const isToday = getTodayIsoDate() === cell.iso;
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedDate(cell.iso!)}
                      className={`h-14 sm:h-20 rounded-xl border p-1.5 flex flex-col justify-between text-left transition-colors ${
                        isSelected
                          ? 'bg-[#0F2342] border-[#0F2342] text-white dark:bg-[#4B83C3] dark:border-[#4B83C3]'
                          : isToday
                          ? 'bg-[#EEF4FB] dark:bg-[#182945] border-[#4B83C3] text-[#0F2342] dark:text-white'
                          : 'bg-[#FAF8F4] dark:bg-[#0D1627] border-[#EFECE4] dark:border-[#1E2D47] text-[#0F2342] dark:text-slate-200 hover:border-[#4B83C3]'
                      }`}
                    >
                      <span className="font-mono tabular-nums text-xs font-semibold">{cell.day}</span>
                      {dayItems.length > 0 && (
                        <span
                          className={`text-[10px] font-mono tabular-nums truncate ${
                            isSelected ? 'text-white/90' : 'text-[#4B83C3] dark:text-[#6BA4E0]'
                          }`}
                        >
                          {dayItems.length} agenda
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {viewMode === 'weekly' && (
            <div className="space-y-3">
              {weekDays.map((wd) => {
                const items = itemsByDate.get(wd.iso) || [];
                const isSelected = selectedDate === wd.iso;
                return (
                  <button
                    key={wd.iso}
                    type="button"
                    onClick={() => setSelectedDate(wd.iso)}
                    className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#4B83C3] bg-[#EEF4FB]/60 dark:bg-[#182945]'
                        : 'border-[#EFECE4] dark:border-[#1E2D47] bg-[#FAF8F4] dark:bg-[#0D1627]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-sm font-semibold text-[#0F2342] dark:text-white">
                      <span>{wd.label}</span>
                      <span className="text-xs font-mono text-[#5A677D] dark:text-slate-400">
                        {items.length} kegiatan
                      </span>
                    </div>
                    {items.length > 0 && (
                      <div className="mt-1.5 space-y-1">
                        {items.map((it) => (
                          <div key={it.id} className="text-xs text-[#344259] dark:text-slate-300">
                            {it.time ? `${it.time} · ` : ''}
                            {it.title} ({it.source})
                          </div>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {viewMode === 'daily' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  aria-label="Pilih tanggal tampilan harian"
                  className="min-h-[42px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
                />
                <span className="text-xs text-[#5A677D] dark:text-slate-400">
                  {selectedDayItems.length} item pada tanggal ini
                </span>
              </div>
              {selectedDayItems.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#5A677D] dark:text-slate-400">
                  Tidak ada agenda pada {formatDateId(selectedDate)}.
                </div>
              ) : (
                <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
                  {selectedDayItems.map((it) => (
                    <div key={it.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-[#0F2342] dark:text-white">{it.title}</div>
                        <div className="text-xs text-[#5A677D] dark:text-slate-400">
                          {it.source} · {it.category}
                          {it.time ? ` · ${it.time}` : ''}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Selected Date Detail */}
        <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFECE4] dark:border-[#1E2D47]">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#4B83C3]" />
              <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
                {formatDateId(selectedDate)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => openAdd(selectedDate)}
              className="text-xs font-semibold text-[#4B83C3] hover:underline"
            >
              + Tambah
            </button>
          </div>

          {selectedDayItems.length === 0 ? (
            <p className="text-sm text-[#5A677D] dark:text-slate-400 py-4">
              Belum ada kegiatan pada tanggal ini.
            </p>
          ) : (
            <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
              {selectedDayItems.map((item) => (
                <div key={item.id} className="py-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0F2342] dark:text-white">{item.title}</div>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-0.5">
                      {item.source} · {item.category}
                      {item.time ? ` · ${item.time}` : ''}
                    </div>
                  </div>
                  {item.rawEvent && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(item.rawEvent!)}
                        aria-label={`Edit agenda ${item.title}`}
                        className="p-2 text-[#5A677D] hover:bg-[#FAF8F4] rounded-lg"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item.rawEvent!)}
                        aria-label={`Hapus agenda ${item.title}`}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Agenda Keluarga' : 'Tambah Agenda Keluarga'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formErr && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {formErr}
            </div>
          )}
          <div>
            <label htmlFor="ev-title" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Judul Agenda *
            </label>
            <input
              id="ev-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Kunjungan keluarga / Rapat sekolah"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ev-date" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Tanggal *
              </label>
              <input
                id="ev-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="ev-time" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Jam (Opsional)
              </label>
              <input
                id="ev-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ev-cat" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Kategori
              </label>
              <select
                id="ev-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ev-mem" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Terkait Anggota (Opsional)
              </label>
              <input
                id="ev-mem"
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="ev-desc" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Keterangan
            </label>
            <textarea
              id="ev-desc"
              rows={2}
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
              Simpan Agenda
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        message={`Hapus agenda "${deleteTarget?.title || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteEvent(deleteTarget.id);
            showToast('Agenda dihapus.');
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
