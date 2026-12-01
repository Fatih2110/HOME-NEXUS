import React, { useMemo, useState } from 'react';
import { AlertCircle, Minus, Package, Pencil, Plus, Search, ShoppingCart, Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { InventoryCategory, InventoryItem } from '../../types/nexus';
import { getLowStockItems } from '../../utils/calculations';
import { createId } from '../../utils/formatters';
import { validatePositiveNumber, validateRequiredText } from '../../utils/validators';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

const INV_CATEGORIES: InventoryCategory[] = ['Sembako', 'Dapur', 'Bayi & Anak', 'Kebersihan', 'Kesehatan', 'Lainnya'];

export const InventoryView: React.FC = () => {
  const { inventory, saveInventoryItem, deleteInventoryItem, addInventoryToShopping, showToast } = useNexus();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [onlyLow, setOnlyLow] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryCategory>('Sembako');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [minThreshold, setMinThreshold] = useState('1');
  const [location, setLocation] = useState('');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);

  const alerts = useMemo(() => getLowStockItems(inventory), [inventory]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCategory('Sembako');
    setQuantity('1');
    setUnit('kg');
    setMinThreshold('1');
    setLocation('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditing(item);
    setName(item.name);
    setCategory(item.category);
    setQuantity(String(item.quantity));
    setUnit(item.unit);
    setMinThreshold(String(item.minThreshold));
    setLocation(item.location || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nErr = validateRequiredText(name, 'Nama barang');
    if (nErr) return setFormError(nErr);
    const qErr = validatePositiveNumber(quantity, 'Jumlah stok', true);
    if (qErr) return setFormError(qErr);
    const uErr = validateRequiredText(unit, 'Satuan');
    if (uErr) return setFormError(uErr);
    const mErr = validatePositiveNumber(minThreshold, 'Batas minimum', true);
    if (mErr) return setFormError(mErr);

    await saveInventoryItem({
      id: editing?.id || createId('inv'),
      name: name.trim(),
      category,
      quantity: Number(quantity),
      unit: unit.trim(),
      minThreshold: Number(minThreshold),
      location: location.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    setModalOpen(false);
    showToast(editing ? 'Stok barang diperbarui.' : 'Barang ditambahkan ke stok rumah.');
  };

  const adjustQty = async (item: InventoryItem, delta: number) => {
    const nextQty = Math.max(0, Number((item.quantity + delta).toFixed(2)));
    await saveInventoryItem({
      ...item,
      quantity: nextQty,
      updatedAt: new Date().toISOString(),
    });
  };

  const filtered = useMemo(() => {
    return inventory.filter((item) => {
      if (categoryFilter !== 'Semua' && item.category !== categoryFilter) return false;
      if (onlyLow && item.quantity > item.minThreshold) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return item.name.toLowerCase().includes(q) || (item.location || '').toLowerCase().includes(q);
      }
      return true;
    });
  }, [inventory, categoryFilter, onlyLow, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Stok Kebutuhan Rumah
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Pantau stok beras, minyak, susu, popok, sabun, dan kebutuhan pokok lainnya.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Stok</span>
        </button>
      </div>

      {alerts.alertCount > 0 && (
        <div
          role="status"
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-950 dark:text-amber-100">
              <span className="font-semibold">Peringatan Stok:</span>{' '}
              {alerts.outOfStock.length} barang habis dan {alerts.lowStock.length} barang menipis.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOnlyLow((v) => !v)}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800 whitespace-nowrap self-start sm:self-center"
          >
            {onlyLow ? 'Tampilkan Semua' : 'Lihat yang Menipis'}
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6F7C91] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama barang atau lokasi penyimpanan..."
            aria-label="Cari stok rumah"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter kategori stok"
          className="min-h-[44px] px-3.5 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
        >
          <option value="Semua">Semua Kategori</option>
          {INV_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Belum ada catatan stok barang"
          description="Catat persediaan beras, minyak goreng, gula, telur, susu, popok, dan perlengkapan kebersihan untuk menerima peringatan saat stok menipis."
          actionLabel="Tambah Barang Pertama"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const isOut = item.quantity <= 0;
            const isLow = !isOut && item.quantity <= item.minThreshold;
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-[#0F2342] dark:text-white truncate">
                      {item.name}
                    </h3>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-0.5">
                      {item.category}
                      {item.location ? ` · ${item.location}` : ''} · Min {item.minThreshold} {item.unit}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5A677D] hover:bg-[#FAF8F4] dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Hapus ${item.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#EFECE4] dark:border-[#1E2D47]">
                  <div>
                    <div className="font-mono tabular-nums text-xl font-bold text-[#0F2342] dark:text-white">
                      {item.quantity} <span className="text-xs font-normal text-[#5A677D]">{item.unit}</span>
                    </div>
                    <div
                      className={`text-xs font-semibold mt-0.5 ${
                        isOut
                          ? 'text-red-600 dark:text-red-400'
                          : isLow
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isOut ? 'Status: Habis' : isLow ? 'Status: Menipis' : 'Status: Aman'}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => adjustQty(item, -1)}
                      aria-label={`Kurangi stok ${item.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-[#0F2342] dark:text-white hover:bg-[#FAF8F4] dark:hover:bg-slate-800"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustQty(item, 1)}
                      aria-label={`Tambah stok ${item.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-[#0F2342] dark:text-white hover:bg-[#FAF8F4] dark:hover:bg-slate-800"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {(isOut || isLow) && (
                  <button
                    type="button"
                    onClick={() => addInventoryToShopping(item)}
                    className="min-h-[42px] w-full flex items-center justify-center gap-2 rounded-xl bg-[#EEF4FB] dark:bg-[#1B3358] text-[#0F2342] dark:text-white text-xs font-semibold hover:bg-[#DCE8F7] transition-colors"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Masukkan ke Daftar Belanja</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Stok Barang' : 'Tambah Stok Barang'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}
          <div>
            <label htmlFor="inv-name" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Nama Barang *
            </label>
            <input
              id="inv-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Beras Pandan Wangi, Susu Anak, Deterjen"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="inv-cat" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Kategori
              </label>
              <select
                id="inv-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as InventoryCategory)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                {INV_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="inv-loc" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Lokasi Simpan (Opsional)
              </label>
              <input
                id="inv-loc"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Contoh: Rak Dapur, Gudang"
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="inv-qty" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Jumlah *
              </label>
              <input
                id="inv-qty"
                type="number"
                step="any"
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="inv-unit" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Satuan *
              </label>
              <input
                id="inv-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="kg / liter / pcs"
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="inv-min" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Batas Min *
              </label>
              <input
                id="inv-min"
                type="number"
                step="any"
                min="0"
                value={minThreshold}
                onChange={(e) => setMinThreshold(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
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
              Simpan Stok
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        message={`Hapus "${deleteTarget?.name || ''}" dari daftar stok rumah?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteInventoryItem(deleteTarget.id);
            showToast('Stok barang dihapus.');
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
