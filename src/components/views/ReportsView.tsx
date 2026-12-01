import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import {
  buildMonthlyCashflowSeries,
  calculateAge,
  calculateFinancialSummary,
  calculateInstallmentRemaining,
  calculateSavingsProgress,
  getLatestGrowthByChild,
} from '../../utils/calculations';
import { buildCsvContent, downloadTextFile, exportFamilyReportPdf } from '../../utils/exporters';
import { formatCurrency, formatDateId, getCurrentMonthKey } from '../../utils/formatters';
import { CashflowBarChart } from '../ui/Charts';

export const ReportsView: React.FC = () => {
  const {
    profile,
    settings,
    transactions,
    savings,
    installments,
    tasks,
    children,
    growthRecords,
    exportBackup,
    showToast,
  } = useNexus();

  const [periodMonth, setPeriodMonth] = useState(getCurrentMonthKey());
  const [filterAllTime, setFilterAllTime] = useState(false);

  const activeMonth = filterAllTime ? undefined : periodMonth;
  const fin = useMemo(
    () => calculateFinancialSummary(transactions, activeMonth),
    [transactions, activeMonth]
  );
  const cashflowSeries = useMemo(() => buildMonthlyCashflowSeries(transactions, 6), [transactions]);

  const totalSavings = savings.reduce((s, g) => s + g.currentAmount, 0);
  const totalSavingsTarget = savings.reduce((s, g) => s + g.targetAmount, 0);
  const totalRemainingInstallment = installments.reduce((s, i) => s + i.remainingObligation, 0);
  const completedTasks = tasks.filter((t) => t.completed).length;

  const handleExportPdf = async () => {
    const payload = await exportBackup();
    exportFamilyReportPdf(payload, activeMonth);
    showToast('Laporan PDF berhasil diunduh.');
  };

  const handleExportFinanceCsv = () => {
    const rows = transactions
      .filter((t) => !activeMonth || t.date.startsWith(activeMonth))
      .map((t) => [
        t.date,
        t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
        t.category,
        t.description,
        t.memberName || '',
        t.amount,
      ]);
    const csv = buildCsvContent(
      ['Tanggal', 'Tipe', 'Kategori', 'Keterangan', 'Anggota', `Nominal (${settings.currency})`],
      rows
    );
    downloadTextFile(`HOME_NEXUS_Keuangan_${activeMonth || 'Semua'}.csv`, csv, 'text/csv;charset=utf-8');
    showToast('Laporan Keuangan CSV diunduh.');
  };

  const handleExportFullSummaryCsv = () => {
    const rows: Array<Array<unknown>> = [
      ['Keuangan', 'Total Pemasukan', fin.totalIncome],
      ['Keuangan', 'Total Pengeluaran', fin.totalExpense],
      ['Keuangan', 'Saldo Bersih', fin.balance],
      ['Tabungan', 'Total Terkumpul', totalSavings],
      ['Tabungan', 'Total Target', totalSavingsTarget],
      ['Cicilan', 'Total Sisa Kewajiban', totalRemainingInstallment],
      ['Rumah Tangga', 'Tugas Selesai', `${completedTasks} / ${tasks.length}`],
    ];
    for (const c of children) {
      const latest = getLatestGrowthByChild(growthRecords, c.id);
      rows.push([
        'Pertumbuhan Anak',
        `${c.name} (${calculateAge(c.birthDate).formatted})`,
        latest ? `${latest.weightKg} kg / ${latest.heightCm} cm` : 'Belum diukur',
      ]);
    }
    const csv = buildCsvContent(['Bagian', 'Indikator', 'Nilai'], rows);
    downloadTextFile(`HOME_NEXUS_Ringkasan_${activeMonth || 'Lengkap'}.csv`, csv, 'text/csv;charset=utf-8');
    showToast('Ringkasan Laporan CSV diunduh.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Laporan Terpadu Keluarga
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Ringkasan pemasukan, pengeluaran, tabungan, cicilan, pekerjaan rumah, dan pertumbuhan anak.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportFinanceCsv}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-xs font-semibold text-[#0F2342] dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#4B83C3]" />
            <span>CSV Keuangan</span>
          </button>
          <button
            type="button"
            onClick={handleExportFullSummaryCsv}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-xs font-semibold text-[#0F2342] dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#4B83C3]" />
            <span>CSV Ringkasan</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            <span>Unduh PDF</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Cetak laporan"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-[#0F2342] dark:text-slate-200"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Period Filter */}
      <div className="flex flex-wrap items-center gap-3 no-print">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFECE4] dark:bg-[#16233B]">
          <button
            type="button"
            onClick={() => setFilterAllTime(false)}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold ${
              !filterAllTime ? 'bg-white dark:bg-[#0F2342] text-[#0F2342] dark:text-white' : 'text-[#5A677D] dark:text-slate-400'
            }`}
          >
            Per Bulan
          </button>
          <button
            type="button"
            onClick={() => setFilterAllTime(true)}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold ${
              filterAllTime ? 'bg-white dark:bg-[#0F2342] text-[#0F2342] dark:text-white' : 'text-[#5A677D] dark:text-slate-400'
            }`}
          >
            Semua Waktu
          </button>
        </div>
        {!filterAllTime && (
          <input
            type="month"
            value={periodMonth}
            onChange={(e) => setPeriodMonth(e.target.value)}
            aria-label="Pilih bulan laporan"
            className="min-h-[42px] px-3 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-sm text-[#0F2342] dark:text-white"
          />
        )}
      </div>

      {/* Print Header */}
      <div className="hidden print:block pb-4 border-b border-slate-300">
        <h1 className="text-xl font-bold">HOME NEXUS – Laporan {profile?.familyName}</h1>
        <p className="text-xs text-slate-600">Periode: {activeMonth || 'Semua Waktu'}</p>
      </div>

      {/* Financial Report */}
      <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6 space-y-5">
        <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
          1. Ringkasan Pemasukan & Pengeluaran ({activeMonth || 'Semua Waktu'})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#16233B] p-4">
            <div className="text-xs text-[#5A677D] dark:text-slate-400">Total Pemasukan</div>
            <div className="font-mono tabular-nums text-lg font-bold text-emerald-700 dark:text-emerald-400 mt-1">
              {formatCurrency(fin.totalIncome, settings.currency)}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#16233B] p-4">
            <div className="text-xs text-[#5A677D] dark:text-slate-400">Total Pengeluaran</div>
            <div className="font-mono tabular-nums text-lg font-bold text-red-600 dark:text-red-400 mt-1">
              {formatCurrency(fin.totalExpense, settings.currency)}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#16233B] p-4">
            <div className="text-xs text-[#5A677D] dark:text-slate-400">Saldo Periode</div>
            <div className="font-mono tabular-nums text-lg font-bold text-[#0F2342] dark:text-white mt-1">
              {formatCurrency(fin.balance, settings.currency)}
            </div>
          </div>
        </div>
        <CashflowBarChart data={cashflowSeries} currency={settings.currency} />
      </section>

      {/* Savings & Installments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
            2. Laporan Tabungan
          </h3>
          {savings.length === 0 ? (
            <p className="text-sm text-[#5A677D] dark:text-slate-400">Belum ada data tabungan.</p>
          ) : (
            <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
              {savings.map((s) => {
                const p = calculateSavingsProgress(s);
                return (
                  <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium text-[#0F2342] dark:text-white">{s.name}</div>
                      <div className="text-xs text-[#5A677D] dark:text-slate-400">{s.category}</div>
                    </div>
                    <div className="text-right font-mono tabular-nums text-xs">
                      <div className="font-semibold text-[#0F2342] dark:text-white">
                        {formatCurrency(s.currentAmount, settings.currency)}
                      </div>
                      <div className="text-[#4B83C3]">{p.percent}% dari target</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
            3. Laporan Cicilan
          </h3>
          {installments.length === 0 ? (
            <p className="text-sm text-[#5A677D] dark:text-slate-400">Belum ada data cicilan.</p>
          ) : (
            <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
              {installments.map((inst) => {
                const calc = calculateInstallmentRemaining(inst);
                return (
                  <div key={inst.id} className="py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium text-[#0F2342] dark:text-white">{inst.name}</div>
                      <div className="text-xs text-[#5A677D] dark:text-slate-400">
                        {inst.status} · Jatuh tempo {formatDateId(inst.nextDueDate)}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums text-xs">
                      <div className="font-semibold text-[#0F2342] dark:text-white">
                        Sisa {formatCurrency(calc.remainingAmount, settings.currency)}
                      </div>
                      <div className="text-[#5A677D] dark:text-slate-400">{calc.progressPercent}% lunas</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Household & Child Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
            4. Laporan Pekerjaan Rumah
          </h3>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#16233B] p-4">
              <div className="text-xs text-[#5A677D] dark:text-slate-400">Tugas Selesai</div>
              <div className="font-mono tabular-nums text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                {completedTasks}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#16233B] p-4">
              <div className="text-xs text-[#5A677D] dark:text-slate-400">Total Terdaftar</div>
              <div className="font-mono tabular-nums text-xl font-bold text-[#0F2342] dark:text-white mt-1">
                {tasks.length}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
            5. Laporan Pertumbuhan Anak
          </h3>
          {children.length === 0 ? (
            <p className="text-sm text-[#5A677D] dark:text-slate-400">Belum ada profil anak.</p>
          ) : (
            <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
              {children.map((c) => {
                const latest = getLatestGrowthByChild(growthRecords, c.id);
                return (
                  <div key={c.id} className="py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium text-[#0F2342] dark:text-white">{c.name}</div>
                      <div className="text-xs text-[#5A677D] dark:text-slate-400">
                        Usia {calculateAge(c.birthDate).formatted}
                      </div>
                    </div>
                    <div className="font-mono tabular-nums text-xs font-semibold text-[#0F2342] dark:text-white">
                      {latest ? `${latest.weightKg} kg · ${latest.heightCm} cm` : 'Belum diukur'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
