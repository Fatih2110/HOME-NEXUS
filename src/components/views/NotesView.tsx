import React, { useMemo, useState } from 'react';
import { NotebookPen, Pencil, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { FamilyNote, NoteCategory } from '../../types/nexus';
import { createId } from '../../utils/formatters';
import { validateRequiredText } from '../../utils/validators';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

const NOTE_CATEGORIES: NoteCategory[] = ['Pribadi', 'Ide', 'Dokumentasi', 'Resep & Rumah', 'Lainnya'];

export const NotesView: React.FC = () => {
  const { notes, saveNote, deleteNote, showToast } = useNexus();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Semua');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FamilyNote | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<NoteCategory>('Ide');
  const [content, setContent] = useState('');
  const [pinned, setPinned] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<FamilyNote | null>(null);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCategory('Ide');
    setContent('');
    setPinned(false);
    setFormErr('');
    setModalOpen(true);
  };

  const openEdit = (n: FamilyNote) => {
    setEditing(n);
    setTitle(n.title);
    setCategory(n.category);
    setContent(n.content);
    setPinned(n.pinned);
    setFormErr('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const tErr = validateRequiredText(title, 'Judul catatan');
    if (tErr) return setFormErr(tErr);
    const cErr = validateRequiredText(content, 'Isi catatan');
    if (cErr) return setFormErr(cErr);

    await saveNote({
      id: editing?.id || createId('note'),
      title: title.trim(),
      category,
      content: content.trim(),
      pinned,
      updatedAt: new Date().toISOString(),
    });
    setModalOpen(false);
    showToast(editing ? 'Catatan diperbarui.' : 'Catatan disimpan.');
  };

  const filtered = useMemo(() => {
    return notes
      .filter((n) => {
        if (categoryFilter !== 'Semua' && n.category !== categoryFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, categoryFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Catatan & Dokumentasi Keluarga
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Simpan ide rumah tangga, catatan penting, resep, atau dokumentasi keluarga.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Catatan</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6F7C91] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul atau isi catatan..."
            aria-label="Cari catatan keluarga"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter kategori catatan"
          className="min-h-[44px] px-3.5 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
        >
          <option value="Semua">Semua Kategori</option>
          {NOTE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="Belum ada catatan keluarga"
          description="Buat catatan untuk menyimpan dokumen penting, ide liburan, daftar nomor darurat, atau resep masakan favorit keluarga."
          actionLabel="Buat Catatan Pertama"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((n) => (
            <article
              key={n.id}
              className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
                    {n.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => saveNote({ ...n, pinned: !n.pinned })}
                    aria-label={n.pinned ? `Lepas sematan ${n.title}` : `Sematkan ${n.title}`}
                    className={`p-1.5 rounded-lg shrink-0 ${
                      n.pinned ? 'text-[#4B83C3]' : 'text-[#9AA6B8] hover:text-[#0F2342]'
                    }`}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-xs text-[#5A677D] dark:text-slate-400">
                  {n.category} · {new Date(n.updatedAt).toLocaleDateString('id-ID')}
                  {n.pinned ? ' · Disematkan' : ''}
                </div>
                <p className="text-sm text-[#344259] dark:text-slate-300 whitespace-pre-line line-clamp-5 leading-relaxed">
                  {n.content}
                </p>
              </div>
              <div className="flex justify-end gap-1 pt-2 border-t border-[#EFECE4] dark:border-[#1E2D47]">
                <button
                  type="button"
                  onClick={() => openEdit(n)}
                  aria-label={`Edit catatan ${n.title}`}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#5A677D] hover:bg-[#FAF8F4] dark:hover:bg-slate-800"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(n)}
                  aria-label={`Hapus catatan ${n.title}`}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Catatan' : 'Tambah Catatan'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formErr && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {formErr}
            </div>
          )}
          <div>
            <label htmlFor="note-title" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Judul *
            </label>
            <input
              id="note-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="note-cat" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Kategori
              </label>
              <select
                id="note-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as NoteCategory)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                {NOTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F2342] dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="w-4 h-4 accent-[#0F2342]"
                />
                <span>Sematkan di atas</span>
              </label>
            </div>
          </div>
          <div>
            <label htmlFor="note-body" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Isi Catatan *
            </label>
            <textarea
              id="note-body"
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] p-3 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
              Batal
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan Catatan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        message={`Hapus catatan "${deleteTarget?.title || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteNote(deleteTarget.id);
            showToast('Catatan dihapus.');
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
