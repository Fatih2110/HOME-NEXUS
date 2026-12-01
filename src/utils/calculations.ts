import type {
  ChildGrowthRecord,
  FinanceBudget,
  FinanceTransaction,
  HabitLog,
  InstallmentItem,
  InventoryItem,
  SavingsGoal,
  ShoppingItem,
} from '../types/nexus';

export interface AgeResult {
  years: number;
  months: number;
  days: number;
  totalMonths: number;
  formatted: string;
}

export function calculateAge(birthDateStr: string, referenceDate = new Date()): AgeResult {
  const parts = birthDateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return { years: 0, months: 0, days: 0, totalMonths: 0, formatted: '-' };
  }
  const birth = new Date(parts[0], parts[1] - 1, parts[2]);
  const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  if (birth > ref) {
    return { years: 0, months: 0, days: 0, totalMonths: 0, formatted: '0 hari' };
  }

  let years = ref.getFullYear() - birth.getFullYear();
  let months = ref.getMonth() - birth.getMonth();
  let days = ref.getDate() - birth.getDate();

  if (days < 0) {
    const prevMonthLastDay = new Date(ref.getFullYear(), ref.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const totalMonths = years * 12 + months;
  const segments: string[] = [];
  if (years > 0) segments.push(`${years} thn`);
  if (months > 0) segments.push(`${months} bln`);
  if (years === 0 && days > 0) segments.push(`${days} hr`);
  if (segments.length === 0) segments.push('Baru lahir');

  return {
    years,
    months,
    days,
    totalMonths,
    formatted: segments.join(' '),
  };
}

export interface FinancialSummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  expenseByCategory: Array<{ category: string; amount: number; percent: number }>;
  incomeByCategory: Array<{ category: string; amount: number; percent: number }>;
}

export function calculateFinancialSummary(
  transactions: FinanceTransaction[],
  monthKey?: string
): FinancialSummary {
  const filtered = monthKey
    ? transactions.filter((t) => t.date.startsWith(monthKey))
    : transactions;

  let totalIncome = 0;
  let totalExpense = 0;
  const expenseMap = new Map<string, number>();
  const incomeMap = new Map<string, number>();

  for (const tx of filtered) {
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      totalIncome += amt;
      incomeMap.set(tx.category, (incomeMap.get(tx.category) || 0) + amt);
    } else {
      totalExpense += amt;
      expenseMap.set(tx.category, (expenseMap.get(tx.category) || 0) + amt);
    }
  }

  const expenseByCategory = Array.from(expenseMap.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percent: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const incomeByCategory = Array.from(incomeMap.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percent: totalIncome > 0 ? Math.round((amount / totalIncome) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    expenseByCategory,
    incomeByCategory,
  };
}

export interface BudgetUsageRow {
  id: string;
  category: string;
  monthKey: string;
  limitAmount: number;
  spentAmount: number;
  remainingAmount: number;
  percent: number;
  isOverBudget: boolean;
}

export function calculateBudgetUsage(
  transactions: FinanceTransaction[],
  budgets: FinanceBudget[],
  monthKey: string
): BudgetUsageRow[] {
  const monthBudgets = budgets.filter((b) => b.monthKey === monthKey);
  const spentByCategory = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === 'expense' && tx.date.startsWith(monthKey)) {
      spentByCategory.set(tx.category, (spentByCategory.get(tx.category) || 0) + tx.amount);
    }
  }

  return monthBudgets.map((b) => {
    const spentAmount = spentByCategory.get(b.category) || 0;
    const remainingAmount = b.limitAmount - spentAmount;
    const percent = b.limitAmount > 0 ? Math.min(999, Math.round((spentAmount / b.limitAmount) * 100)) : 0;
    return {
      id: b.id,
      category: b.category,
      monthKey: b.monthKey,
      limitAmount: b.limitAmount,
      spentAmount,
      remainingAmount,
      percent,
      isOverBudget: spentAmount > b.limitAmount,
    };
  });
}

export function calculateSavingsProgress(goal: Pick<SavingsGoal, 'currentAmount' | 'targetAmount'>) {
  const current = Math.max(0, goal.currentAmount);
  const target = Math.max(0, goal.targetAmount);
  const remaining = Math.max(0, target - current);
  const percent = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  return {
    percent,
    remaining,
    isCompleted: target > 0 && current >= target,
  };
}

export function calculateInstallmentRemaining(item: InstallmentItem) {
  const remainingAmount = Math.max(0, item.remainingObligation);
  const totalObligation = Math.max(0, item.totalObligation);
  const paidAmount = Math.max(0, totalObligation - remainingAmount);
  const progressPercent =
    totalObligation > 0 ? Math.min(100, Math.round((paidAmount / totalObligation) * 100)) : 0;
  const remainingMonths = Math.max(0, item.totalTenorMonths - item.paidMonths);
  return {
    remainingAmount,
    paidAmount,
    progressPercent,
    remainingMonths,
    isPaidOff: remainingAmount === 0 || item.status === 'Lunas',
  };
}

export function calculateShoppingTotals(items: ShoppingItem[]) {
  let totalEstimated = 0;
  let checkedEstimated = 0;
  let remainingEstimated = 0;
  let checkedItems = 0;

  for (const item of items) {
    const lineTotal = (Number(item.quantity) || 0) * (Number(item.estimatedPrice) || 0);
    totalEstimated += lineTotal;
    if (item.checked) {
      checkedEstimated += lineTotal;
      checkedItems += 1;
    } else {
      remainingEstimated += lineTotal;
    }
  }

  return {
    totalEstimated,
    checkedEstimated,
    remainingEstimated,
    totalItems: items.length,
    checkedItems,
  };
}

export function getLowStockItems(items: InventoryItem[]) {
  const outOfStock = items.filter((item) => item.quantity <= 0);
  const lowStock = items.filter((item) => item.quantity > 0 && item.quantity <= item.minThreshold);
  return {
    outOfStock,
    lowStock,
    alertCount: outOfStock.length + lowStock.length,
  };
}

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function calculateHabitStreak(logs: HabitLog[], habitId: string, todayIso: string) {
  const completedDates = new Set(
    logs.filter((l) => l.habitId === habitId && l.completed).map((l) => l.date)
  );

  let currentStreak = 0;
  let cursor = completedDates.has(todayIso) ? todayIso : shiftIsoDate(todayIso, -1);

  while (completedDates.has(cursor)) {
    currentStreak += 1;
    cursor = shiftIsoDate(cursor, -1);
  }

  let last30Count = 0;
  for (let i = 0; i < 30; i++) {
    if (completedDates.has(shiftIsoDate(todayIso, -i))) {
      last30Count += 1;
    }
  }

  return {
    currentStreak,
    totalCompleted: completedDates.size,
    completionRate30d: Math.round((last30Count / 30) * 100),
  };
}

export function getLatestGrowthByChild(records: ChildGrowthRecord[], childId: string): ChildGrowthRecord | null {
  const list = records
    .filter((r) => r.childId === childId)
    .sort((a, b) => a.date.localeCompare(b.date));
  return list.length > 0 ? list[list.length - 1] : null;
}

export function buildMonthlyCashflowSeries(
  transactions: FinanceTransaction[],
  monthsBack = 6,
  now = new Date()
) {
  const series: Array<{ monthKey: string; label: string; income: number; expense: number }> = [];
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(d);
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.date.startsWith(monthKey)) {
        if (tx.type === 'income') income += tx.amount;
        else expense += tx.amount;
      }
    }
    series.push({ monthKey, label, income, expense });
  }
  return series;
}
