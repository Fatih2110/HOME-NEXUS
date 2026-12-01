import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { InstallmentItem } from '../../types/nexus';
import { calculateInstallmentRemaining } from '../../utils/calculations';
import { createId, formatCurrency, formatDateId, getTodayIsoDate } from '../../utils/formatters';
import { validateIsoDate, validatePositiveNumber, validateRequiredText } from '../../utils/validators';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

export const InstallmentsView: React.FC = () => {
  const {
    installments,
    installmentPayments,
    settings,
    saveInstallment,
    deleteInstallment,
    recordInstallmentPayment,
    showToast,
  } = useNexus();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InstallmentItem | null>(null);
  const [name, setName] = useState('');
  const [lender, setLender] = useState('');
  const [monthlyAmount, setMonthlyAmount] = useState('');
  const [totalTenorMonths, setTotalTenorMonths] = useState('12');
  const [paidMonths, setPaidMonths] = useState('0');
  const [totalObligation, setTotalObligation] = useState('');
  const [remainingObligation, setRemainingObligation] = useState('');
  const [nextDueDate, setNextDueDate] = useState(getTodayIsoDate());
  const [formErr, setFormErr] = useState('');

  const [payTarget, setPayTarget] = useState<InstallmentItem | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(getTodayIsoDate());
  const [payNote, setPayNote] = useState('');
  const [payErr, setPayErr] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<InstallmentItem | null>(null);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setLender('');
    setMonthlyAmount('');
    setTotalTenorMonths('12');
    setPaidMonths('0');
    setTotalObligation('');
    setRemainingObligation('');
    setNextDueDate(getTodayIsoDate());
    setFormErr('');
    setModalOpen(true);
  };

  const openEdit = (item: InstallmentItem) => {
    setEditing(item);
    setName(item.name);
    setLender(item.lender || '');
    setMonthlyAmount(String(item.monthlyAmount));
    setTotalTenorMonths(String(item.totalTenorMonths));
    setPaidMonths(String(item.paidMonths));
    setTotalObligation(String(item.totalObligation));
    setRemainingObligation(String(item.remainingObligation));
    setNextDueDate(item.nextDueDate);
    setFormErr('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nErr = validateRequiredText(name, 'Nama cicilan');
    if (nErr) return setFormErr(nErr);
    const mErr = validatePositiveNumber(monthlyAmount, 'Nominal cicilan per bulan');
    if (mErr) return setFormErr(mErr);
    const tErr = validatePositiveNumber(totalObligation, 'Total kewajiban');
    if (tErr) return setFormErr(tErr);
    const rErr = validatePositiveNumber(remainingObligation, 'Sisa kewajiban', true);
    if (rErr) return setFormErr(rErr);
    const dErr = validateIsoDate(nextDueDate, 'Tanggal jatuh tempo');
    if (dErr) return setFormErr(dErr);

    const rem = Number(remainingObligation);
    const dueDay = Number(nextDueDate.split('-')[2]) || 1;
    await saveInstallment({
      id: editing?.id || createId('inst'),
      name: name.trim(),
      lender: lender.trim() || undefined,
      monthlyAmount: Number(monthlyAmount),
      totalTenorMonths: Math.max(1, Number(totalTenorMonths) || 1),
      paidMonths: Math.max(0, Number(paidMonths) || 0),
      totalObligation: Number(totalObligation),
      remainingObligation: rem,
      dueDayOfMonth: dueDay,
      nextDueDate,
      status: rem === 0 ? 'Lunas' : 'Aktif',
    });
    setModalOpen(false);
    showToast(editing ? 'Data cicilan diperbarui.' : 'Cicilan baru ditambahkan.');
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const aErr = validatePositiveNumber(payAmount, 'Nominal pembayaran');
    if (aErr) return setPayErr(aErr);
    const dErr = validateIsoDate(payDate, 'Tanggal bayar');
    if (dErr) return setPayErr(dErr);

    await recordInstallmentPayment({
      id: createId('ipay'),
      installmentId: payTarget.id,
      amount: Number(payAmount),
      date: payDate,
      note: payNote.trim() || undefined,
    });
    setPayTarget(null);
    setPayErr('');
    setPayNote('');
    showToast('Pembayaran cicilan tercatat.');
  };

  const totalRemaining = installments.reduce((s, i) => s + i.remainingObligation, 0);
  const monthlyCommitment = installments
    .filter((i) => i.status === 'Aktif')
    .reduce((s, i) => s + i.monthlyAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Cicilan & Kewajiban Bulanan
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Catat nominal, tanggal jatuh tempo, sisa kewajiban, dan riwayat pembayaran cicilan.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Cicilan</span>
        </button>
      </div>

      {installments.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5">
            <div className="text-xs text-[#5A677D] dark:text-slate-400">Komitmen Bulanan Aktif</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0F2342] dark:text-white mt-1">
              {formatCurrency(monthlyCommitment, settings.currency)}
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5">
            <div className="text-xs text-[#5A677D] dark:text-slate-400">Total Sisa Kewajiban</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#4B83C3] mt-1">
              {formatCurrency(totalRemaining, settings.currency)}
            </div>
          </div>
        </div>
      )}

      {installments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Belum ada catatan cicilan"
          description="Catat cicilan rumah, kendaraan, atau kewajiban rutin lainnya untuk memantau jatuh tempo dan sisa kewajiban."
          actionLabel="Tambah Cicilan Pertama"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {installments.map((item) => {
            const calc = calculateInstallmentRemaining(item);
            const history = installmentPayments
              .filter((p) => p.installmentId === item.id)
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 4);

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
                      {item.name}
                    </h3>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-0.5">
                      {item.lender ? `${item.lender} · ` : ''}
                      Status: {item.status} · Jatuh tempo: {formatDateId(item.nextDueDate)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit cicilan ${item.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5A677D]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Hapus cicilan ${item.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-[#5A677D] dark:text-slate-400">Angsuran / Bulan</div>
                    <div className="font-mono tabular-nums text-sm font-bold text-[#0F2342] dark:text-white mt-0.5">
                      {formatCurrency(item.monthlyAmount, settings.currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5A677D] dark:text-slate-400">Sisa Kewajiban</div>
                    <div className="font-mono tabular-nums text-sm font-bold text-[#4B83C3] mt-0.5">
                      {formatCurrency(calc.remainingAmount, settings.currency)}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-[#5A677D] dark:text-slate-400 font-mono tabular-nums">
                    <span>Terbayar {item.paidMonths}/{item.totalTenorMonths} bln</span>
                    <span>{calc.progressPercent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFECE4] dark:bg-[#1E2D47] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0F2342] dark:bg-[#6BA4E0]"
                      style={{ width: `${calc.progressPercent}%` }}
                    />
                  </div>
                </div>

                {item.status !== 'Lunas' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPayTarget(item);
                      setPayAmount(String(item.monthlyAmount));
                      setPayDate(getTodayIsoDate());
                      setPayErr('');
                    }}
                    className="min-h-[42px] w-full rounded-xl bg-[#EEF4FB] dark:bg-[#1B3358] text-[#0F2342] dark:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Catat Pembayaran</span>
                  </button>
                )}

                {history.length > 0 && (
                  <div className="pt-3 border-t border-[#EFECE4] dark:border-[#1E2D47] space-y-1.5">
                    <div className="text-xs font-semibold text-[#5A677D] dark:text-slate-400">
                      Riwayat Pembayaran
                    </div>
                    {history.map((p) => (
                      <div key={p.id} className="flex justify-between text-xs">
                        <span className="text-[#5A677D] dark:text-slate-400">
                          {formatDateId(p.date)} {p.note ? `· ${p.note}` : ''}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(p.amount, settings.currency)}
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Cicilan' : 'Tambah Cicilan'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formErr && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {formErr}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="inst-name" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Nama Cicilan *
              </label>
              <input
                id="inst-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: KPR Rumah"
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="inst-lender" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Lembaga / Bank (Opsional)
              </label>
              <input
                id="inst-lender"
                type="text"
                value={lender}
                onChange={(e) => setLender(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="inst-monthly" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Nominal / Bulan *
              </label>
              <input
                id="inst-monthly"
                type="number"
                min="1"
                value={monthlyAmount}
                onChange={(e) => setMonthlyAmount(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="inst-due" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Jatuh Tempo Berikutnya *
              </label>
              <input
                id="inst-due"
                type="date"
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="inst-total" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Total Kewajiban *
              </label>
              <input
                id="inst-total"
                type="number"
                min="1"
                value={totalObligation}
                onChange={(e) => setTotalObligation(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="inst-rem" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Sisa Kewajiban *
              </label>
              <input
                id="inst-rem"
                type="number"
                min="0"
                value={remainingObligation}
                onChange={(e) => setRemainingObligation(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="inst-tenor" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Total Tenor (Bulan)
              </label>
              <input
                id="inst-tenor"
                type="number"
                min="1"
                value={totalTenorMonths}
                onChange={(e) => setTotalTenorMonths(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="inst-paid" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Sudah Dibayar (Bulan)
              </label>
              <input
                id="inst-paid"
                type="number"
                min="0"
                value={paidMonths}
                onChange={(e) => setPaidMonths(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
              Batal
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan Cicilan
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!payTarget} onClose={() => setPayTarget(null)} title={`Bayar ${payTarget?.name || ''}`}>
        <form onSubmit={handleRecordPayment} className="space-y-4">
          {payErr && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {payErr}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pay-amt" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Nominal Bayar *
              </label>
              <input
                id="pay-amt"
                type="number"
                min="1"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="pay-date" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Tanggal Bayar *
              </label>
              <input
                id="pay-date"
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="pay-note" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Catatan (Opsional)
            </label>
            <input
              id="pay-note"
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setPayTarget(null)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
              Batal
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Konfirmasi Pembayaran
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        message={`Hapus data cicilan "${deleteTarget?.name || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteInstallment(deleteTarget.id);
            showToast('Data cicilan dihapus.');
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
