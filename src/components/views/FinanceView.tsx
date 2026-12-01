import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Wallet } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { FinanceBudget, FinanceTransaction, TransactionType } from '../../types/nexus';
import {
  buildMonthlyCashflowSeries,
  calculateBudgetUsage,
  calculateFinancialSummary,
} from '../../utils/calculations';
import { createId, formatCurrency, formatDateId, getCurrentMonthKey, getTodayIsoDate } from '../../utils/formatters';
import { validatePositiveNumber, validateRequiredText, validateTransactionInput } from '../../utils/validators';
import { CashflowBarChart } from '../ui/Charts';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

const EXPENSE_CATEGORIES = ['Belanja Dapur', 'Tagihan & Utilitas', 'Pendidikan', 'Kesehatan', 'Transportasi', 'Rumah Tangga', 'Lainnya'];
const INCOME_CATEGORIES = ['Gaji', 'Usaha', 'Bonus', 'Investasi', 'Lainnya'];

export const FinanceView: React.FC = () => {
  const { transactions, budgets, settings, profile, saveTransaction, deleteTransaction, saveBudget, deleteBudget, showToast } =
    useNexus();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [txDate, setTxDate] = useState(getTodayIsoDate());
  const [txDesc, setTxDesc] = useState('');
  const [txMember, setTxMember] = useState('');
  const [txErr, setTxErr] = useState('');

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [bCat, setBCat] = useState(EXPENSE_CATEGORIES[0]);
  const [bLimit, setBLimit] = useState('');
  const [bErr, setBErr] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<
    { kind: 'tx'; item: FinanceTransaction } | { kind: 'budget'; item: FinanceBudget } | null
  >(null);

  const summary = useMemo(
    () => calculateFinancialSummary(transactions, selectedMonth),
    [transactions, selectedMonth]
  );
  const allTimeSummary = useMemo(() => calculateFinancialSummary(transactions), [transactions]);
  const cashflowSeries = useMemo(() => buildMonthlyCashflowSeries(transactions, 6), [transactions]);
  const budgetUsage = useMemo(
    () => calculateBudgetUsage(transactions, budgets, selectedMonth),
    [transactions, budgets, selectedMonth]
  );

  const openAddTx = (defaultType: TransactionType = 'expense') => {
    setEditingTx(null);
    setTxType(defaultType);
    setTxAmount('');
    setTxCategory(defaultType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
    setTxDate(getTodayIsoDate());
    setTxDesc('');
    setTxMember(profile?.members[0]?.name || '');
    setTxErr('');
    setTxModalOpen(true);
  };

  const openEditTx = (tx: FinanceTransaction) => {
    setEditingTx(tx);
    setTxType(tx.type);
    setTxAmount(String(tx.amount));
    setTxCategory(tx.category);
    setTxDate(tx.date);
    setTxDesc(tx.description);
    setTxMember(tx.memberName || '');
    setTxErr('');
    setTxModalOpen(true);
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateTransactionInput({
      amount: txAmount,
      category: txCategory,
      date: txDate,
      description: txDesc,
    });
    if (!res.valid) {
      setTxErr(Object.values(res.errors)[0]);
      return;
    }

    await saveTransaction({
      id: editingTx?.id || createId('tx'),
      type: txType,
      amount: Number(txAmount),
      category: txCategory.trim(),
      date: txDate,
      description: txDesc.trim(),
      memberName: txMember.trim() || undefined,
      createdAt: editingTx?.createdAt || new Date().toISOString(),
    });
    setTxModalOpen(false);
    showToast(editingTx ? 'Transaksi diperbarui.' : 'Transaksi keuangan dicatat.');
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const cErr = validateRequiredText(bCat, 'Kategori');
    if (cErr) return setBErr(cErr);
    const lErr = validatePositiveNumber(bLimit, 'Batas anggaran');
    if (lErr) return setBErr(lErr);

    const existing = budgets.find((b) => b.category === bCat && b.monthKey === selectedMonth);
    await saveBudget({
      id: existing?.id || createId('bdg'),
      category: bCat,
      monthKey: selectedMonth,
      limitAmount: Number(bLimit),
    });
    setBudgetModalOpen(false);
    setBLimit('');
    setBErr('');
    showToast('Anggaran bulanan disimpan.');
  };

  const filteredTx = useMemo(() => {
    return transactions
      .filter((t) => {
        if (selectedMonth && !t.date.startsWith(selectedMonth)) return false;
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            t.description.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            (t.memberName || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, selectedMonth, typeFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Keuangan & Anggaran Keluarga
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Pantau pemasukan, pengeluaran, anggaran per kategori, dan saldo bersih keluarga.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setBErr('');
              setBudgetModalOpen(true);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm font-medium text-[#0F2342] dark:text-slate-200 whitespace-nowrap"
          >
            Atur Anggaran
          </button>
          <button
            type="button"
            onClick={() => openAddTx('expense')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Transaksi</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5">
          <div className="text-xs text-[#5A677D] dark:text-slate-400">Pemasukan ({selectedMonth || 'Semua'})</div>
          <div className="font-mono tabular-nums text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
            {formatCurrency(summary.totalIncome, settings.currency)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5">
          <div className="text-xs text-[#5A677D] dark:text-slate-400">Pengeluaran ({selectedMonth || 'Semua'})</div>
          <div className="font-mono tabular-nums text-xl font-bold text-red-600 dark:text-red-400 mt-1">
            {formatCurrency(summary.totalExpense, settings.currency)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5">
          <div className="text-xs text-[#5A677D] dark:text-slate-400">Selisih Bulan Dipilih</div>
          <div className="font-mono tabular-nums text-xl font-bold text-[#0F2342] dark:text-white mt-1">
            {formatCurrency(summary.balance, settings.currency)}
          </div>
        </div>
        <div className="rounded-2xl bg-[#0F2342] dark:bg-[#16233B] text-white border border-[#1E365C] p-5">
          <div className="text-xs text-[#9DC1EA]">Saldo Kumulatif Total</div>
          <div className="font-mono tabular-nums text-xl font-bold mt-1">
            {formatCurrency(allTimeSummary.balance, settings.currency)}
          </div>
        </div>
      </div>

      {/* Charts + Budgets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6">
          <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white mb-4">
            Grafik Arus Kas Bulanan
          </h3>
          <CashflowBarChart data={cashflowSeries} currency={settings.currency} />
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
              Anggaran Bulan {selectedMonth}
            </h3>
          </div>
          {budgetUsage.length === 0 ? (
            <p className="text-sm text-[#5A677D] dark:text-slate-400 py-4">
              Belum ada batas anggaran untuk bulan ini. Klik "Atur Anggaran" untuk membatasi pengeluaran per kategori.
            </p>
          ) : (
            <div className="space-y-4">
              {budgetUsage.map((b) => (
                <div key={b.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0F2342] dark:text-white">{b.category}</span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono tabular-nums ${
                          b.isOverBudget ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-[#5A677D] dark:text-slate-400'
                        }`}
                      >
                        {formatCurrency(b.spentAmount, settings.currency)} / {formatCurrency(b.limitAmount, settings.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'budget', item: budgets.find((x) => x.id === b.id)! })}
                        aria-label={`Hapus anggaran ${b.category}`}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFECE4] dark:bg-[#1E2D47] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        b.isOverBudget ? 'bg-red-600' : b.percent > 80 ? 'bg-amber-500' : 'bg-[#4B83C3]'
                      }`}
                      style={{ width: `${Math.min(100, b.percent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Filters & Transaction List */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6F7C91] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari keterangan atau kategori transaksi..."
            aria-label="Cari transaksi keuangan"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
          />
        </div>
        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          aria-label="Pilih bulan transaksi"
          className="min-h-[44px] px-3.5 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
        />
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFECE4] dark:bg-[#16233B]">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'income', label: 'Pemasukan' },
              { id: 'expense', label: 'Pengeluaran' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTypeFilter(t.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                typeFilter === t.id
                  ? 'bg-white dark:bg-[#0F2342] text-[#0F2342] dark:text-white'
                  : 'text-[#5A677D] dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filteredTx.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Belum ada transaksi pada periode ini"
          description="Catat pemasukan dan pengeluaran keluarga agar saldo otomatis serta grafik keuangan terbarui."
          actionLabel="Catat Transaksi Pertama"
          onAction={() => openAddTx('income')}
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
          {filteredTx.map((tx) => (
            <div key={tx.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#0F2342] dark:text-white">
                  {tx.description}
                </div>
                <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-0.5">
                  {tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'} · {tx.category} · {formatDateId(tx.date)}
                  {tx.memberName ? ` · ${tx.memberName}` : ''}
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span
                  className={`font-mono tabular-nums text-sm font-bold ${
                    tx.type === 'income'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  {formatCurrency(tx.amount, settings.currency)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditTx(tx)}
                    aria-label={`Edit transaksi ${tx.description}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A677D] hover:bg-[#FAF8F4] dark:hover:bg-slate-800"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ kind: 'tx', item: tx })}
                    aria-label={`Hapus transaksi ${tx.description}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Transaction Modal */}
      <Modal open={txModalOpen} onClose={() => setTxModalOpen(false)} title={editingTx ? 'Edit Transaksi' : 'Catat Transaksi Keuangan'}>
        <form onSubmit={handleSaveTx} className="space-y-4">
          {txErr && (
            <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {txErr}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#EFECE4] dark:bg-[#16233B]">
            <button
              type="button"
              onClick={() => {
                setTxType('income');
                setTxCategory(INCOME_CATEGORIES[0]);
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold ${
                txType === 'income' ? 'bg-emerald-600 text-white' : 'text-[#5A677D] dark:text-slate-300'
              }`}
            >
              Pemasukan
            </button>
            <button
              type="button"
              onClick={() => {
                setTxType('expense');
                setTxCategory(EXPENSE_CATEGORIES[0]);
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold ${
                txType === 'expense' ? 'bg-red-600 text-white' : 'text-[#5A677D] dark:text-slate-300'
              }`}
            >
              Pengeluaran
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tx-amt" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Nominal ({settings.currency}) *
              </label>
              <input
                id="tx-amt"
                type="number"
                min="1"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="Contoh: 250000"
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="tx-date" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Tanggal *
              </label>
              <input
                id="tx-date"
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tx-cat" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Kategori *
              </label>
              <select
                id="tx-cat"
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                {(txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tx-mem" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Anggota (Opsional)
              </label>
              <input
                id="tx-mem"
                type="text"
                value={txMember}
                onChange={(e) => setTxMember(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tx-desc" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Keterangan *
            </label>
            <input
              id="tx-desc"
              type="text"
              value={txDesc}
              onChange={(e) => setTxDesc(e.target.value)}
              placeholder="Contoh: Belanja kebutuhan mingguan"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setTxModalOpen(false)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
              Batal
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan Transaksi
            </button>
          </div>
        </form>
      </Modal>

      {/* Budget Modal */}
      <Modal open={budgetModalOpen} onClose={() => setBudgetModalOpen(false)} title={`Atur Anggaran (${selectedMonth})`}>
        <form onSubmit={handleSaveBudget} className="space-y-4">
          {bErr && (
            <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {bErr}
            </div>
          )}
          <div>
            <label htmlFor="b-cat" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Kategori Pengeluaran
            </label>
            <select
              id="b-cat"
              value={bCat}
              onChange={(e) => setBCat(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="b-limit" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Batas Anggaran Bulanan ({settings.currency}) *
            </label>
            <input
              id="b-limit"
              type="number"
              min="1"
              value={bLimit}
              onChange={(e) => setBLimit(e.target.value)}
              placeholder="Contoh: 3000000"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setBudgetModalOpen(false)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
              Batal
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan Anggaran
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        message={
          deleteTarget?.kind === 'tx'
            ? `Hapus transaksi "${deleteTarget.item.description}"?`
            : `Hapus anggaran kategori "${deleteTarget?.item.category || ''}"?`
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          if (deleteTarget.kind === 'tx') await deleteTransaction(deleteTarget.item.id);
          else await deleteBudget(deleteTarget.item.id);
          showToast('Data keuangan dihapus.');
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
