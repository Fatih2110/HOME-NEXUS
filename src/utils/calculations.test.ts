import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMonthlyCashflowSeries,
  calculateAge,
  calculateBudgetUsage,
  calculateFinancialSummary,
  calculateHabitStreak,
  calculateInstallmentRemaining,
  calculateSavingsProgress,
  calculateShoppingTotals,
  getLowStockItems,
} from './calculations';

test('calculateAge computes years, months, and days accurately', () => {
  const ref = new Date(2026, 11, 1); // 2026-12-01
  const toddler = calculateAge('2024-06-15', ref);
  assert.equal(toddler.years, 2);
  assert.equal(toddler.months, 5);
  assert.equal(toddler.formatted, '2 thn 5 bln');

  const infant = calculateAge('2026-10-20', ref);
  assert.equal(infant.years, 0);
  assert.equal(infant.months, 1);
  assert.equal(infant.days, 11);
  assert.equal(infant.formatted, '1 bln 11 hr');
});

test('calculateFinancialSummary aggregates income, expense, and balance', () => {
  const txs = [
    { id: '1', type: 'income' as const, amount: 12000000, category: 'Gaji', date: '2026-12-01', description: 'Gaji Utama', createdAt: '' },
    { id: '2', type: 'expense' as const, amount: 3500000, category: 'Belanja Dapur', date: '2026-12-02', description: 'Belanja Bulanan', createdAt: '' },
    { id: '3', type: 'expense' as const, amount: 1500000, category: 'Tagihan', date: '2026-12-03', description: 'Listrik & Air', createdAt: '' },
    { id: '4', type: 'expense' as const, amount: 900000, category: 'Transport', date: '2026-11-28', description: 'BBM', createdAt: '' },
  ];

  const dec = calculateFinancialSummary(txs, '2026-12');
  assert.equal(dec.totalIncome, 12000000);
  assert.equal(dec.totalExpense, 5000000);
  assert.equal(dec.balance, 7000000);
  assert.equal(dec.expenseByCategory[0].category, 'Belanja Dapur');
  assert.equal(dec.expenseByCategory[0].percent, 70);
});

test('calculateBudgetUsage detects over-budget categories', () => {
  const txs = [
    { id: '1', type: 'expense' as const, amount: 2200000, category: 'Dapur', date: '2026-12-01', description: 'Pasar', createdAt: '' },
  ];
  const budgets = [
    { id: 'b1', category: 'Dapur', monthKey: '2026-12', limitAmount: 2000000 },
    { id: 'b2', category: 'Pendidikan', monthKey: '2026-12', limitAmount: 1000000 },
  ];

  const usage = calculateBudgetUsage(txs, budgets, '2026-12');
  assert.equal(usage[0].isOverBudget, true);
  assert.equal(usage[0].percent, 110);
  assert.equal(usage[1].spentAmount, 0);
  assert.equal(usage[1].isOverBudget, false);
});

test('calculateSavingsProgress & calculateInstallmentRemaining compute accurate percentages', () => {
  const sav = calculateSavingsProgress({ currentAmount: 7500000, targetAmount: 10000000 });
  assert.equal(sav.percent, 75);
  assert.equal(sav.remaining, 2500000);
  assert.equal(sav.isCompleted, false);

  const inst = calculateInstallmentRemaining({
    id: 'i1',
    name: 'KPR Rumah',
    monthlyAmount: 4000000,
    totalTenorMonths: 10,
    paidMonths: 4,
    totalObligation: 40000000,
    remainingObligation: 24000000,
    dueDayOfMonth: 10,
    nextDueDate: '2026-12-10',
    status: 'Aktif',
  });
  assert.equal(inst.paidAmount, 16000000);
  assert.equal(inst.progressPercent, 40);
  assert.equal(inst.remainingMonths, 6);
  assert.equal(inst.isPaidOff, false);
});

test('calculateShoppingTotals & getLowStockItems handle totals and low stock alerts', () => {
  const shopping = calculateShoppingTotals([
    { id: 's1', name: 'Beras', category: 'Sembako', quantity: 2, unit: 'sak', estimatedPrice: 75000, checked: true, createdAt: '' },
    { id: 's2', name: 'Telur', category: 'Sembako', quantity: 1, unit: 'kg', estimatedPrice: 32000, checked: false, createdAt: '' },
  ]);
  assert.equal(shopping.totalEstimated, 182000);
  assert.equal(shopping.checkedEstimated, 150000);
  assert.equal(shopping.remainingEstimated, 32000);

  const stockAlerts = getLowStockItems([
    { id: 'v1', name: 'Susu', category: 'Bayi & Anak', quantity: 0, unit: 'kaleng', minThreshold: 1, updatedAt: '' },
    { id: 'v2', name: 'Minyak', category: 'Dapur', quantity: 1, unit: 'liter', minThreshold: 2, updatedAt: '' },
    { id: 'v3', name: 'Gula', category: 'Sembako', quantity: 5, unit: 'kg', minThreshold: 1, updatedAt: '' },
  ]);
  assert.equal(stockAlerts.outOfStock.length, 1);
  assert.equal(stockAlerts.lowStock.length, 1);
  assert.equal(stockAlerts.alertCount, 2);
});

test('calculateHabitStreak and buildMonthlyCashflowSeries compute accurate streaks and series', () => {
  const logs = [
    { id: 'h1_2026-12-01', habitId: 'h1', date: '2026-12-01', completed: true },
    { id: 'h1_2026-11-30', habitId: 'h1', date: '2026-11-30', completed: true },
    { id: 'h1_2026-11-29', habitId: 'h1', date: '2026-11-29', completed: true },
    { id: 'h1_2026-11-27', habitId: 'h1', date: '2026-11-27', completed: true },
  ];
  const streak = calculateHabitStreak(logs, 'h1', '2026-12-01');
  assert.equal(streak.currentStreak, 3);
  assert.equal(streak.totalCompleted, 4);

  const series = buildMonthlyCashflowSeries([], 6, new Date(2026, 11, 1));
  assert.equal(series.length, 6);
  assert.equal(series[5].monthKey, '2026-12');
});
