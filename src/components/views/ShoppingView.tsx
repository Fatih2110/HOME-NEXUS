import React, { useMemo, useState } from 'react';
import { CheckSquare, Pencil, Plus, Search, ShoppingCart, Square, Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { ShoppingCategory, ShoppingItem } from '../../types/nexus';
import { calculateShoppingTotals } from '../../utils/calculations';
import { createId, formatCurrency } from '../../utils/formatters';
import { validatePositiveNumber, validateRequiredText } from '../../utils/validators';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

const SHOP_CATEGORIES: ShoppingCategory[] = ['Sembako', 'Dapur', 'Bayi & Anak', 'Kebersihan', 'Rumah Tangga', 'Lainnya'];

export const ShoppingView: React.FC = () => {
  const { shopping, settings, saveShoppingItem, toggleShoppingItem, deleteShoppingItem, showToast } = useNexus();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Semua');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ShoppingItem | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ShoppingCategory>('Sembako');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [estimatedPrice, setEstimatedPrice] = useState('0');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ShoppingItem | null>(null);

  const totals = useMemo(() => calculateShoppingTotals(shopping), [shopping]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCategory('Sembako');
    setQuantity('1');
    setUnit('pcs');
    setEstimatedPrice('0');
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item: ShoppingItem) => {
    setEditing(item);
    setName(item.name);
    setCategory(item.category);
    setQuantity(String(item.quantity));
    setUnit(item.unit);
    setEstimatedPrice(String(item.estimatedPrice));
    setNotes(item.notes || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nErr = validateRequiredText(name, 'Nama barang');
    if (nErr) return setFormError(nErr);
    const qErr = validatePositiveNumber(quantity, 'Jumlah');
    if (qErr) return setFormError(qErr);
    const uErr = validateRequiredText(unit, 'Satuan');
    if (uErr) return setFormError(uErr);
    const pErr = validatePositiveNumber(estimatedPrice, 'Estimasi harga satuan', true);
    if (pErr) return setFormError(pErr);

    await saveShoppingItem({
      id: editing?.id || createId('shop'),
      name: name.trim(),
      category,
      quantity: Number(quantity),
      unit: unit.trim(),
      estimatedPrice: Number(estimatedPrice),
      checked: editing?.checked || false,
      linkedInventoryId: editing?.linkedInventoryId,
      notes: notes.trim() || undefined,
      createdAt: editing?.createdAt || new Date().toISOString(),
    });
    setModalOpen(false);
    showToast(editing ? 'Item belanja diperbarui.' : 'Item ditambahkan ke daftar belanja.');
  };

  const filtered = useMemo(() => {
    return shopping
      .filter((s) => {
        if (categoryFilter !== 'Semua' && s.category !== categoryFilter) return false;
        if (search.trim()) {
          return s.name.toLowerCase().includes(search.toLowerCase());
        }
        return true;
      })
      .sort((a, b) => Number(a.checked) - Number(b.checked));
  }, [shopping, categoryFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Daftar Belanja Keluarga
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Rencanakan belanja dengan kalkulasi total estimasi otomatis.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Barang</span>
        </button>
      </div>

      {/* Automatic Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-4">
          <div className="text-xs text-[#5A677D] dark:text-slate-400">Total Estimasi Belanja</div>
          <div className="font-mono tabular-nums text-xl font-bold text-[#0F2342] dark:text-white mt-1">
            {formatCurrency(totals.totalEstimated, settings.currency)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-4">
          <div className="text-xs text-[#5A677D] dark:text-slate-400">Sudah Dibeli ({totals.checkedItems}/{totals.totalItems})</div>
          <div className="font-mono tabular-nums text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
            {formatCurrency(totals.checkedEstimated, settings.currency)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-4">
          <div className="text-xs text-[#5A677D] dark:text-slate-400">Sisa Anggaran Belanja</div>
          <div className="font-mono tabular-nums text-xl font-bold text-[#4B83C3] mt-1">
            {formatCurrency(totals.remainingEstimated, settings.currency)}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6F7C91] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari barang belanja..."
            aria-label="Cari daftar belanja"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter kategori belanja"
          className="min-h-[44px] px-3.5 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
        >
          <option value="Semua">Semua Kategori</option>
          {SHOP_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Daftar belanja masih kosong"
          description="Tambahkan barang belanja beserta jumlah dan perkiraan harga satuan untuk menghitung total belanja keluarga secara otomatis."
          actionLabel="Tambah Barang Belanja"
          onAction={openAdd}
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
          {filtered.map((item) => {
            const subtotal = item.quantity * item.estimatedPrice;
            return (
              <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleShoppingItem(item)}
                    aria-label={item.checked ? `Batalkan centang ${item.name}` : `Tandai ${item.name} sudah dibeli`}
                    className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl shrink-0"
                  >
                    {item.checked ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Square className="w-5 h-5 text-[#9AA6B8]" />
                    )}
                  </button>
                  <div className="min-w-0 pt-1">
                    <div
                      className={`text-sm font-semibold ${
                        item.checked ? 'line-through text-[#7B879B] dark:text-slate-500' : 'text-[#0F2342] dark:text-white'
                      }`}
                    >
                      {item.name}
                    </div>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-0.5">
                      {item.category} · <span className="font-mono tabular-nums">{item.quantity} {item.unit}</span> ×{' '}
                      <span className="font-mono tabular-nums">{formatCurrency(item.estimatedPrice, settings.currency)}</span>
                    </div>
                    {item.notes && <div className="text-xs text-[#6F7C91] mt-0.5">{item.notes}</div>}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="font-mono tabular-nums text-sm font-bold text-[#0F2342] dark:text-white">
                    {formatCurrency(subtotal, settings.currency)}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.name}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A677D] hover:bg-[#FAF8F4] dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Hapus ${item.name}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Item Belanja' : 'Tambah Item Belanja'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}
          <div>
            <label htmlFor="shop-name" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Nama Barang *
            </label>
            <input
              id="shop-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Telur Ayam"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="shop-cat" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Kategori
              </label>
              <select
                id="shop-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ShoppingCategory)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                {SHOP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="shop-price" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Harga Satuan ({settings.currency})
              </label>
              <input
                id="shop-price"
                type="number"
                min="0"
                value={estimatedPrice}
                onChange={(e) => setEstimatedPrice(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="shop-qty" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Jumlah *
              </label>
              <input
                id="shop-qty"
                type="number"
                step="any"
                min="0.1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="shop-unit" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Satuan *
              </label>
              <input
                id="shop-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="kg / pack / botol"
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="shop-notes" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Catatan (Opsional)
            </label>
            <input
              id="shop-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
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
              Simpan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        message={`Hapus "${deleteTarget?.name || ''}" dari daftar belanja?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteShoppingItem(deleteTarget.id);
            showToast('Item belanja dihapus.');
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
