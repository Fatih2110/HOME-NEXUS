import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Pencil, PiggyBank, Plus, Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { SavingsGoal } from '../../types/nexus';
import { calculateSavingsProgress } from '../../utils/calculations';
import { createId, formatCurrency, formatDateId, getTodayIsoDate } from '../../utils/formatters';
import { validateIsoDate, validatePositiveNumber, validateRequiredText } from '../../utils/validators';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

const SAVING_CATEGORIES: SavingsGoal['category'][] = [
  'Dana Darurat',
  'Pendidikan Anak',
  'Liburan',
  'Rumah',
  'Kendaraan',
  'Lainnya',
];

export const SavingsView: React.FC = () => {
  const { savings, savingsTx, settings, saveSavingsGoal, deleteSavingsGoal, addSavingsTransaction, showToast } =
    useNexus();

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<SavingsGoal['category']>('Dana Darurat');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [goalErr, setGoalErr] = useState('');

  const [txGoal, setTxGoal] = useState<SavingsGoal | null>(null);
  const [txType, setTxType] = useState<'deposit' | 'withdraw'>('deposit');
  const [txAmt, setTxAmt] = useState('');
  const [txDate, setTxDate] = useState(getTodayIsoDate());
  const [txNote, setTxNote] = useState('');
  const [txErr, setTxErr] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);

  const openAddGoal = () => {
    setEditing(null);
    setName('');
    setCategory('Dana Darurat');
    setTargetAmount('');
    setCurrentAmount('0');
    setTargetDate('');
    setGoalErr('');
    setGoalModalOpen(true);
  };

  const openEditGoal = (g: SavingsGoal) => {
    setEditing(g);
    setName(g.name);
    setCategory(g.category);
    setTargetAmount(String(g.targetAmount));
    setCurrentAmount(String(g.currentAmount));
    setTargetDate(g.targetDate || '');
    setGoalErr('');
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const nErr = validateRequiredText(name, 'Nama target tabungan');
    if (nErr) return setGoalErr(nErr);
    const tErr = validatePositiveNumber(targetAmount, 'Target nominal');
    if (tErr) return setGoalErr(tErr);
    const cErr = validatePositiveNumber(currentAmount, 'Saldo awal', true);
    if (cErr) return setGoalErr(cErr);

    await saveSavingsGoal({
      id: editing?.id || createId('sav'),
      name: name.trim(),
      category,
      targetAmount: Number(targetAmount),
      currentAmount: Number(currentAmount),
      targetDate: targetDate || undefined,
      createdAt: editing?.createdAt || new Date().toISOString(),
    });
    setGoalModalOpen(false);
    showToast(editing ? 'Target tabungan diperbarui.' : 'Target tabungan dibuat.');
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txGoal) return;
    const aErr = validatePositiveNumber(txAmt, 'Nominal');
    if (aErr) return setTxErr(aErr);
    const dErr = validateIsoDate(txDate, 'Tanggal');
    if (dErr) return setTxErr(dErr);

    await addSavingsTransaction({
      id: createId('stx'),
      goalId: txGoal.id,
      type: txType,
      amount: Number(txAmt),
      date: txDate,
      note: txNote.trim() || undefined,
    });
    setTxGoal(null);
    setTxAmt('');
    setTxNote('');
    setTxErr('');
    showToast(txType === 'deposit' ? 'Setoran tabungan dicatat.' : 'Penarikan tabungan dicatat.');
  };

  const totalSaved = savings.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = savings.reduce((s, g) => s + g.targetAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Tabungan & Target Keluarga
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Kelola dana darurat, biaya pendidikan anak, liburan, dan catat riwayat setorannya.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddGoal}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Target Tabungan</span>
        </button>
      </div>

      {savings.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5">
            <div className="text-xs text-[#5A677D] dark:text-slate-400">Total Dana Terkumpul</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0F2342] dark:text-white mt-1">
              {formatCurrency(totalSaved, settings.currency)}
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5">
            <div className="text-xs text-[#5A677D] dark:text-slate-400">Total Target Keseluruhan</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#4B83C3] mt-1">
              {formatCurrency(totalTarget, settings.currency)}
            </div>
          </div>
        </div>
      )}

      {savings.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title="Belum ada target tabungan"
          description="Buat pos tabungan seperti Dana Darurat, Pendidikan Anak, atau Liburan Keluarga dan pantau progress setiap setoran."
          actionLabel="Buat Target Tabungan"
          onAction={openAddGoal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {savings.map((goal) => {
            const prog = calculateSavingsProgress(goal);
            const history = savingsTx
              .filter((t) => t.goalId === goal.id)
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 4);

            return (
              <div
                key={goal.id}
                className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
                      {goal.name}
                    </h3>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-0.5">
                      {goal.category}
                      {goal.targetDate ? ` · Target ${formatDateId(goal.targetDate)}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditGoal(goal)}
                      aria-label={`Edit ${goal.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5A677D]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(goal)}
                      aria-label={`Hapus ${goal.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between font-mono tabular-nums">
                    <span className="text-lg font-bold text-[#0F2342] dark:text-white">
                      {formatCurrency(goal.currentAmount, settings.currency)}
                    </span>
                    <span className="text-xs text-[#5A677D] dark:text-slate-400">
                      Target {formatCurrency(goal.targetAmount, settings.currency)} ({prog.percent}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#EFECE4] dark:bg-[#1E2D47] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0F2342] dark:bg-[#6BA4E0] transition-all"
                      style={{ width: `${prog.percent}%` }}
                    />
                  </div>
                  <div className="text-xs text-[#5A677D] dark:text-slate-400">
                    {prog.isCompleted
                      ? 'Target tabungan telah tercapai.'
                      : `Kurang ${formatCurrency(prog.remaining, settings.currency)} lagi`}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTxGoal(goal);
                      setTxType('deposit');
                      setTxErr('');
                    }}
                    className="flex-1 min-h-[42px] rounded-xl bg-[#EEF4FB] dark:bg-[#1B3358] text-[#0F2342] dark:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <ArrowDownLeft className="w-4 h-4" />
                    <span>Setor Dana</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTxGoal(goal);
                      setTxType('withdraw');
                      setTxErr('');
                    }}
                    className="flex-1 min-h-[42px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-[#0F2342] dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>Tarik Dana</span>
                  </button>
                </div>

                {history.length > 0 && (
                  <div className="pt-3 border-t border-[#EFECE4] dark:border-[#1E2D47] space-y-1.5">
                    <div className="text-xs font-semibold text-[#5A677D] dark:text-slate-400">
                      Riwayat Terakhir
                    </div>
                    {history.map((h) => (
                      <div key={h.id} className="flex items-center justify-between text-xs">
                        <span className="text-[#5A677D] dark:text-slate-400">
                          {formatDateId(h.date)} {h.note ? `· ${h.note}` : ''}
                        </span>
                        <span
                          className={`font-mono tabular-nums font-semibold ${
                            h.type === 'deposit' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
                          }`}
                        >
                          {h.type === 'deposit' ? '+' : '-'}
                          {formatCurrency(h.amount, settings.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={goalModalOpen} onClose={() => setGoalModalOpen(false)} title={editing ? 'Edit Target Tabungan' : 'Tambah Target Tabungan'}>
        <form onSubmit={handleSaveGoal} className="space-y-4">
          {goalErr && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {goalErr}
            </div>
          )}
          <div>
            <label htmlFor="sav-name" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Nama Tabungan *
            </label>
            <input
              id="sav-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Dana Darurat Keluarga"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sav-cat" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Kategori
              </label>
              <select
                id="sav-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as SavingsGoal['category'])}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                {SAVING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sav-date" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Target Tanggal (Opsional)
              </label>
              <input
                id="sav-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sav-target" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Target Nominal *
              </label>
              <input
                id="sav-target"
                type="number"
                min="1"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="sav-cur" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Saldo Terkumpul Saat Ini
              </label>
              <input
                id="sav-cur"
                type="number"
                min="0"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setGoalModalOpen(false)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
              Batal
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan Target
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!txGoal}
        onClose={() => setTxGoal(null)}
        title={txType === 'deposit' ? `Setor ke ${txGoal?.name || ''}` : `Tarik dari ${txGoal?.name || ''}`}
      >
        <form onSubmit={handleSaveTx} className="space-y-4">
          {txErr && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {txErr}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="stx-amt" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Nominal ({settings.currency}) *
              </label>
              <input
                id="stx-amt"
                type="number"
                min="1"
                value={txAmt}
                onChange={(e) => setTxAmt(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="stx-date" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Tanggal *
              </label>
              <input
                id="stx-date"
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="stx-note" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Catatan (Opsional)
            </label>
            <input
              id="stx-note"
              type="text"
              value={txNote}
              onChange={(e) => setTxNote(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setTxGoal(null)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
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
        message={`Hapus target tabungan "${deleteTarget?.name || ''}" beserta riwayat setorannya?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteSavingsGoal(deleteTarget.id);
            showToast('Target tabungan dihapus.');
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
