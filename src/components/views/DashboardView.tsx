import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Baby,
  Bell,
  CalendarDays,
  CheckCircle2,
  Home,
  Package,
  PiggyBank,
  ShoppingCart,
  Wallet,
} from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import {
  buildMonthlyCashflowSeries,
  calculateAge,
  calculateFinancialSummary,
  calculateSavingsProgress,
  getLatestGrowthByChild,
  getLowStockItems,
} from '../../utils/calculations';
import {
  formatCurrency,
  formatDateId,
  formatLongDateId,
  getCurrentMonthKey,
  getGreetingByHour,
  getTodayIsoDate,
} from '../../utils/formatters';
import { CashflowBarChart } from '../ui/Charts';

export const DashboardView: React.FC = () => {
  const {
    profile,
    settings,
    tasks,
    inventory,
    shopping,
    children,
    growthRecords,
    healthRecords,
    transactions,
    savings,
    installments,
    events,
    setActiveMenu,
    toggleTaskCompletion,
  } = useNexus();

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const todayIso = getTodayIsoDate(now);
  const monthKey = getCurrentMonthKey(now);
  const greeting = getGreetingByHour(now.getHours());
  const timeString = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const finSummary = useMemo(
    () => calculateFinancialSummary(transactions, monthKey),
    [transactions, monthKey]
  );
  const cashflowSeries = useMemo(
    () => buildMonthlyCashflowSeries(transactions, 6, now),
    [transactions, now]
  );
  const stockAlerts = useMemo(() => getLowStockItems(inventory), [inventory]);

  const pendingTasks = tasks.filter((t) => !t.completed);
  const completedTasksCount = tasks.filter((t) => t.completed).length;

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((e) => e.date >= todayIso)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4),
    [events, todayIso]
  );

  const reminders = useMemo(() => {
    const items: Array<{ id: string; title: string; detail: string; targetMenu: Parameters<typeof setActiveMenu>[0] }> = [];
    for (const item of stockAlerts.outOfStock.slice(0, 2)) {
      items.push({
        id: `stk_out_${item.id}`,
        title: `Stok habis: ${item.name}`,
        detail: `Sisa 0 ${item.unit}`,
        targetMenu: 'stok-rumah',
      });
    }
    for (const item of stockAlerts.lowStock.slice(0, 2)) {
      items.push({
        id: `stk_low_${item.id}`,
        title: `Stok menipis: ${item.name}`,
        detail: `Sisa ${item.quantity} ${item.unit} (min ${item.minThreshold})`,
        targetMenu: 'stok-rumah',
      });
    }
    for (const inst of installments.filter((i) => i.status === 'Aktif').slice(0, 2)) {
      items.push({
        id: `inst_${inst.id}`,
        title: `Cicilan: ${inst.name}`,
        detail: `Jatuh tempo ${formatDateId(inst.nextDueDate)} · ${formatCurrency(inst.monthlyAmount, settings.currency)}`,
        targetMenu: 'cicilan',
      });
    }
    for (const h of healthRecords.filter((r) => !r.completed && r.nextReminderDate && r.nextReminderDate >= todayIso).slice(0, 2)) {
      items.push({
        id: `hlth_${h.id}`,
        title: `${h.type}: ${h.title}`,
        detail: `Jadwal ${formatDateId(h.nextReminderDate!)}`,
        targetMenu: 'kesehatan-anak',
      });
    }
    return items.slice(0, 5);
  }, [stockAlerts, installments, healthRecords, todayIso, settings.currency]);

  const totalSavings = savings.reduce((acc, s) => acc + s.currentAmount, 0);
  const totalSavingsTarget = savings.reduce((acc, s) => acc + s.targetAmount, 0);
  const savingsPct =
    totalSavingsTarget > 0 ? Math.min(100, Math.round((totalSavings / totalSavingsTarget) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Hero Greeting & Live Clock Card */}
      <section className="rounded-2xl bg-[#0F2342] dark:bg-[#13223B] text-[#FAF8F4] p-5 sm:p-7 border border-[#1E365C] dark:border-[#24395D]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#9DC1EA]">
              {formatLongDateId(now)}
              {profile?.city ? ` · ${profile.city}` : ''}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              {greeting}, {profile?.familyName || 'Keluarga'}
            </h2>
            <p className="text-sm text-[#CBD8EA] max-w-xl">
              {profile?.motto || 'One Home. One Family. One Connected Life.'}
            </p>
          </div>

          <div className="md:text-right shrink-0">
            <div
              data-testid="live-clock"
              className="font-mono tabular-nums text-3xl sm:text-4xl font-bold tracking-tight text-white"
            >
              {timeString}
            </div>
            <div className="text-xs text-[#9DC1EA] mt-1">
              {profile?.members.length ? `${profile.members.length} anggota terdaftar` : 'Pusat kendali rumah tangga'}
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI Grid — optimized for Tablet Landscape & Desktop */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveMenu('keuangan')}
          className="text-left rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 hover:border-[#4B83C3] transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#5A677D] dark:text-slate-400">
            <span>Saldo Bulan Ini</span>
            <Wallet className="w-4 h-4 text-[#4B83C3]" />
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#0F2342] dark:text-white mt-2">
            {formatCurrency(finSummary.balance, settings.currency)}
          </div>
          <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-1.5 font-mono tabular-nums">
            +{formatCurrency(finSummary.totalIncome, settings.currency)} · -
            {formatCurrency(finSummary.totalExpense, settings.currency)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveMenu('rumah-tangga')}
          className="text-left rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 hover:border-[#4B83C3] transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#5A677D] dark:text-slate-400">
            <span>Aktivitas Rumah</span>
            <Home className="w-4 h-4 text-[#4B83C3]" />
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#0F2342] dark:text-white mt-2">
            {pendingTasks.length} Tersisa
          </div>
          <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-1.5">
            {completedTasksCount} tugas selesai
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveMenu('stok-rumah')}
          className="text-left rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 hover:border-[#4B83C3] transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#5A677D] dark:text-slate-400">
            <span>Stok & Belanja</span>
            <Package className="w-4 h-4 text-[#4B83C3]" />
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#0F2342] dark:text-white mt-2">
            {stockAlerts.alertCount} Perlu Restok
          </div>
          <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-1.5">
            {shopping.filter((s) => !s.checked).length} item di daftar belanja
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveMenu('tabungan')}
          className="text-left rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 hover:border-[#4B83C3] transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#5A677D] dark:text-slate-400">
            <span>Total Tabungan</span>
            <PiggyBank className="w-4 h-4 text-[#4B83C3]" />
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#0F2342] dark:text-white mt-2">
            {formatCurrency(totalSavings, settings.currency)}
          </div>
          <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-1.5 font-mono tabular-nums">
            Tercapai {savingsPct}% dari target
          </div>
        </button>
      </section>

      {/* Main Dashboard Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 cols: Financial Chart + Tasks */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-[#F4F1EA]">
                  Arus Kas 6 Bulan Terakhir
                </h3>
                <p className="text-xs text-[#5A677D] dark:text-slate-400">
                  Dihitung langsung dari catatan transaksi keluarga
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveMenu('keuangan')}
                className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B83C3] hover:underline whitespace-nowrap"
              >
                <span>Buka Keuangan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <CashflowBarChart data={cashflowSeries} currency={settings.currency} />
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-[#F4F1EA]">
                  Pekerjaan Rumah Prioritas
                </h3>
                <p className="text-xs text-[#5A677D] dark:text-slate-400">
                  Centang tugas yang sudah selesai dikerjakan
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveMenu('rumah-tangga')}
                className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B83C3] hover:underline whitespace-nowrap"
              >
                <span>Semua Tugas</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {pendingTasks.length === 0 ? (
              <div className="py-6 text-center text-sm text-[#5A677D] dark:text-slate-400">
                Belum ada pekerjaan rumah yang tertunda.
              </div>
            ) : (
              <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
                {pendingTasks.slice(0, 5).map((task) => (
                  <div key={task.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTaskCompletion(task)}
                      className="min-h-[44px] flex items-center gap-3 text-left flex-1 min-w-0"
                    >
                      <CheckCircle2 className="w-5 h-5 text-[#9AA6B8] hover:text-[#4B83C3] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#0F2342] dark:text-white truncate">
                          {task.title}
                        </div>
                        <div className="text-xs text-[#5A677D] dark:text-slate-400">
                          {task.category} · {task.assignee || 'Belum ditugaskan'} · {formatDateId(task.dueDate)}
                        </div>
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right 5 cols: Reminders, Agenda, Child Snapshot */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#4B83C3]" />
                <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-[#F4F1EA]">
                  Pengingat Penting
                </h3>
              </div>
            </div>
            {reminders.length === 0 ? (
              <p className="text-sm text-[#5A677D] dark:text-slate-400 py-3">
                Tidak ada pengingat mendesak saat ini.
              </p>
            ) : (
              <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
                {reminders.map((rem) => (
                  <button
                    key={rem.id}
                    type="button"
                    onClick={() => setActiveMenu(rem.targetMenu)}
                    className="w-full min-h-[44px] py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F4] dark:hover:bg-[#16233B] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#0F2342] dark:text-white truncate">
                        {rem.title}
                      </div>
                      <div className="text-xs text-[#5A677D] dark:text-slate-400 truncate">
                        {rem.detail}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#5A677D] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#4B83C3]" />
                <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-[#F4F1EA]">
                  Agenda Keluarga Mendatang
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveMenu('kalender')}
                className="text-xs font-semibold text-[#4B83C3] hover:underline whitespace-nowrap"
              >
                Kalender
              </button>
            </div>
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-[#5A677D] dark:text-slate-400 py-3">
                Belum ada agenda terjadwal.
              </p>
            ) : (
              <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
                {upcomingEvents.map((ev) => (
                  <div key={ev.id} className="py-2.5">
                    <div className="text-sm font-medium text-[#0F2342] dark:text-white">{ev.title}</div>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400">
                      {formatDateId(ev.date)}
                      {ev.startTime ? ` · ${ev.startTime}` : ''} · {ev.category}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Baby className="w-4 h-4 text-[#4B83C3]" />
                <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-[#F4F1EA]">
                  Perkembangan Anak
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveMenu('perkembangan-anak')}
                className="text-xs font-semibold text-[#4B83C3] hover:underline whitespace-nowrap"
              >
                Detail
              </button>
            </div>
            {children.length === 0 ? (
              <p className="text-sm text-[#5A677D] dark:text-slate-400 py-2">
                Tambahkan profil anak di menu Perkembangan Anak untuk memantau usia, berat, dan tinggi badan.
              </p>
            ) : (
              <div className="space-y-3">
                {children.map((child) => {
                  const age = calculateAge(child.birthDate, now);
                  const latest = getLatestGrowthByChild(growthRecords, child.id);
                  return (
                    <div
                      key={child.id}
                      className="rounded-xl bg-[#FAF8F4] dark:bg-[#16233B] px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#0F2342] dark:text-white">
                          {child.name}
                        </div>
                        <div className="text-xs text-[#5A677D] dark:text-slate-400">
                          Usia {age.formatted}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums text-xs text-[#0F2342] dark:text-slate-200">
                        {latest ? `${latest.weightKg} kg · ${latest.heightCm} cm` : 'Belum diukur'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Quick Actions */}
          <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5">
            <div className="text-xs font-semibold text-[#5A677D] dark:text-slate-400 mb-3">
              Akses Cepat
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveMenu('daftar-belanja')}
                className="min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#16233B] text-xs font-semibold text-[#0F2342] dark:text-slate-200 hover:bg-[#EEF4FB] dark:hover:bg-[#1D2E4D]"
              >
                <ShoppingCart className="w-4 h-4 text-[#4B83C3]" />
                <span>Daftar Belanja</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMenu('laporan')}
                className="min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#16233B] text-xs font-semibold text-[#0F2342] dark:text-slate-200 hover:bg-[#EEF4FB] dark:hover:bg-[#1D2E4D]"
              >
                <PiggyBank className="w-4 h-4 text-[#4B83C3]" />
                <span>Unduh Laporan</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Savings Highlights if any */}
      {savings.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold text-[#0F2342] dark:text-[#F4F1EA]">
              Target Tabungan Keluarga
            </h3>
            <button
              type="button"
              onClick={() => setActiveMenu('tabungan')}
              className="text-xs font-semibold text-[#4B83C3] hover:underline"
            >
              Kelola Tabungan
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {savings.slice(0, 3).map((goal) => {
              const p = calculateSavingsProgress(goal);
              return (
                <div key={goal.id} className="rounded-xl bg-[#FAF8F4] dark:bg-[#16233B] p-4 space-y-2">
                  <div className="flex items-center justify-between text-sm font-semibold text-[#0F2342] dark:text-white">
                    <span className="truncate">{goal.name}</span>
                    <span className="font-mono tabular-nums text-xs text-[#4B83C3]">{p.percent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E6E1D6] dark:bg-[#243452] overflow-hidden">
                    <div className="h-full bg-[#0F2342] dark:bg-[#6BA4E0]" style={{ width: `${p.percent}%` }} />
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#5A677D] dark:text-slate-400">
                    {formatCurrency(goal.currentAmount, settings.currency)} /{' '}
                    {formatCurrency(goal.targetAmount, settings.currency)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
