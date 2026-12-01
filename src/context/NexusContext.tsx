import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearAllNexusData,
  deleteFromStore,
  exportFullDatabase,
  loadAllNexusData,
  putInStore,
  restoreFullDatabase,
  type StoreName,
} from '../db/indexedDb';
import type {
  AppSettings,
  CalendarEvent,
  ChildGrowthRecord,
  ChildHealthRecord,
  ChildMilestone,
  ChildProfile,
  FamilyNote,
  FamilyProfile,
  FinanceBudget,
  FinanceTransaction,
  HabitItem,
  HabitLog,
  HouseholdLog,
  HouseholdTask,
  InstallmentItem,
  InstallmentPayment,
  InventoryItem,
  MenuId,
  NexusBackupPayload,
  SavingsGoal,
  SavingsTransaction,
  ShoppingItem,
  TimelineMoment,
} from '../types/nexus';
import { createId, getTodayIsoDate } from '../utils/formatters';

export const MENU_IDS: MenuId[] = [
  'dashboard',
  'rumah-tangga',
  'stok-rumah',
  'daftar-belanja',
  'perkembangan-anak',
  'kesehatan-anak',
  'keuangan',
  'tabungan',
  'cicilan',
  'kalender',
  'catatan',
  'timeline',
  'habit',
  'laporan',
  'pengaturan',
];

const DEFAULT_SETTINGS: AppSettings = {
  id: 'settings',
  theme: 'light',
  pinEnabled: false,
  pinCode: '',
  notificationsEnabled: false,
  currency: 'IDR',
};

function parseHashMenu(): MenuId {
  if (typeof window === 'undefined') return 'dashboard';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as MenuId;
  return MENU_IDS.includes(raw) ? raw : 'dashboard';
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface NexusState {
  loading: boolean;
  activeMenu: MenuId;
  setActiveMenu: (menu: MenuId) => void;
  isLocked: boolean;
  unlockWithPin: (pin: string) => boolean;
  lockApp: () => void;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
  dismissToast: () => void;

  profile: FamilyProfile | null;
  settings: AppSettings;
  tasks: HouseholdTask[];
  taskLogs: HouseholdLog[];
  inventory: InventoryItem[];
  shopping: ShoppingItem[];
  children: ChildProfile[];
  growthRecords: ChildGrowthRecord[];
  milestones: ChildMilestone[];
  healthRecords: ChildHealthRecord[];
  transactions: FinanceTransaction[];
  budgets: FinanceBudget[];
  savings: SavingsGoal[];
  savingsTx: SavingsTransaction[];
  installments: InstallmentItem[];
  installmentPayments: InstallmentPayment[];
  events: CalendarEvent[];
  notes: FamilyNote[];
  timeline: TimelineMoment[];
  habits: HabitItem[];
  habitLogs: HabitLog[];

  saveProfile: (profile: FamilyProfile) => Promise<void>;
  saveSettings: (settings: AppSettings) => Promise<void>;

  saveTask: (task: HouseholdTask) => Promise<void>;
  toggleTaskCompletion: (task: HouseholdTask, completedBy?: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  saveInventoryItem: (item: InventoryItem) => Promise<void>;
  deleteInventoryItem: (id: string) => Promise<void>;
  addInventoryToShopping: (item: InventoryItem) => Promise<void>;

  saveShoppingItem: (item: ShoppingItem) => Promise<void>;
  toggleShoppingItem: (item: ShoppingItem) => Promise<void>;
  deleteShoppingItem: (id: string) => Promise<void>;

  saveChildProfile: (child: ChildProfile) => Promise<void>;
  deleteChildProfile: (id: string) => Promise<void>;
  saveGrowthRecord: (record: ChildGrowthRecord) => Promise<void>;
  deleteGrowthRecord: (id: string) => Promise<void>;
  saveMilestone: (milestone: ChildMilestone) => Promise<void>;
  deleteMilestone: (id: string) => Promise<void>;

  saveHealthRecord: (record: ChildHealthRecord) => Promise<void>;
  deleteHealthRecord: (id: string) => Promise<void>;

  saveTransaction: (tx: FinanceTransaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  saveBudget: (budget: FinanceBudget) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;

  saveSavingsGoal: (goal: SavingsGoal) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  addSavingsTransaction: (tx: SavingsTransaction) => Promise<void>;

  saveInstallment: (item: InstallmentItem) => Promise<void>;
  deleteInstallment: (id: string) => Promise<void>;
  recordInstallmentPayment: (payment: InstallmentPayment) => Promise<void>;

  saveEvent: (event: CalendarEvent) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;

  saveNote: (note: FamilyNote) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;

  saveTimelineMoment: (moment: TimelineMoment) => Promise<void>;
  deleteTimelineMoment: (id: string) => Promise<void>;

  saveHabit: (habit: HabitItem) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  toggleHabitLog: (habitId: string, date: string) => Promise<void>;

  exportBackup: () => Promise<NexusBackupPayload>;
  restoreBackup: (payload: NexusBackupPayload) => Promise<void>;
  resetAllData: () => Promise<void>;
}

const NexusContext = createContext<NexusState | null>(null);

export const NexusProvider: React.FC<{ children: React.ReactNode }> = ({ children: reactChildren }) => {
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenuState] = useState<MenuId>(parseHashMenu);
  const [isLocked, setIsLocked] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [profile, setProfile] = useState<FamilyProfile | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [tasks, setTasks] = useState<HouseholdTask[]>([]);
  const [taskLogs, setTaskLogs] = useState<HouseholdLog[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [shopping, setShopping] = useState<ShoppingItem[]>([]);
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [growthRecords, setGrowthRecords] = useState<ChildGrowthRecord[]>([]);
  const [milestones, setMilestones] = useState<ChildMilestone[]>([]);
  const [healthRecords, setHealthRecords] = useState<ChildHealthRecord[]>([]);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [budgets, setBudgets] = useState<FinanceBudget[]>([]);
  const [savings, setSavings] = useState<SavingsGoal[]>([]);
  const [savingsTx, setSavingsTx] = useState<SavingsTransaction[]>([]);
  const [installments, setInstallments] = useState<InstallmentItem[]>([]);
  const [installmentPayments, setInstallmentPayments] = useState<InstallmentPayment[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [notes, setNotes] = useState<FamilyNote[]>([]);
  const [timeline, setTimeline] = useState<TimelineMoment[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'success') => {
    const id = createId('toast');
    setToast({ id, text, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const setActiveMenu = useCallback((menu: MenuId) => {
    setActiveMenuState(menu);
    if (typeof window !== 'undefined') {
      const targetHash = `#/${menu}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActiveMenuState(parseHashMenu());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Theme application
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldDark = settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldDark);
    };
    applyTheme();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [settings.theme]);

  const hydrateState = useCallback(async () => {
    try {
      const data = await loadAllNexusData();
      let loadedProfile = data.profile;
      const loadedSettings = data.settings || DEFAULT_SETTINGS;

      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1' && !loadedProfile) {
        const now = new Date().toISOString();
        loadedProfile = {
          id: 'primary',
          familyName: 'Keluarga Nexus',
          city: '',
          motto: 'One Home. One Family. One Connected Life.',
          members: [],
          onboardingCompleted: true,
          createdAt: now,
          updatedAt: now,
        };
        await putInStore('meta', loadedProfile);
      }

      setProfile(loadedProfile);
      setSettings(loadedSettings);
      setIsLocked(Boolean(loadedSettings.pinEnabled && loadedSettings.pinCode));
      setTasks(data.tasks);
      setTaskLogs(data.taskLogs);
      setInventory(data.inventory);
      setShopping(data.shopping);
      setChildren(data.children);
      setGrowthRecords(data.growthRecords);
      setMilestones(data.milestones);
      setHealthRecords(data.healthRecords);
      setTransactions(data.transactions);
      setBudgets(data.budgets);
      setSavings(data.savings);
      setSavingsTx(data.savingsTx);
      setInstallments(data.installments);
      setInstallmentPayments(data.installmentPayments);
      setEvents(data.events);
      setNotes(data.notes);
      setTimeline(data.timeline);
      setHabits(data.habits);
      setHabitLogs(data.habitLogs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateState();
  }, [hydrateState]);

  const unlockWithPin = useCallback(
    (pin: string) => {
      if (pin === settings.pinCode) {
        setIsLocked(false);
        return true;
      }
      return false;
    },
    [settings.pinCode]
  );

  const lockApp = useCallback(() => {
    if (settings.pinEnabled && settings.pinCode) {
      setIsLocked(true);
    }
  }, [settings.pinEnabled, settings.pinCode]);

  const saveProfile = useCallback(async (next: FamilyProfile) => {
    const clean: FamilyProfile = { ...next, id: 'primary', updatedAt: new Date().toISOString() };
    await putInStore('meta', clean);
    setProfile(clean);
  }, []);

  const saveSettings = useCallback(async (next: AppSettings) => {
    const clean: AppSettings = { ...next, id: 'settings' };
    await putInStore('meta', clean);
    setSettings(clean);
  }, []);

  const upsertList = <T extends { id: string }>(
    store: StoreName,
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    item: T
  ) =>
    putInStore(store, item).then(() => {
      setter((prev) => {
        const exists = prev.some((x) => x.id === item.id);
        return exists ? prev.map((x) => (x.id === item.id ? item : x)) : [item, ...prev];
      });
    });

  const removeList = <T extends { id: string }>(
    store: StoreName,
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    id: string
  ) =>
    deleteFromStore(store, id).then(() => {
      setter((prev) => prev.filter((x) => x.id !== id));
    });

  const saveTask = useCallback((task: HouseholdTask) => upsertList('tasks', setTasks, task), []);
  const deleteTask = useCallback((id: string) => removeList('tasks', setTasks, id), []);

  const toggleTaskCompletion = useCallback(async (task: HouseholdTask, completedBy?: string) => {
    const nextCompleted = !task.completed;
    const nowIso = new Date().toISOString();
    const updated: HouseholdTask = {
      ...task,
      completed: nextCompleted,
      completedAt: nextCompleted ? nowIso : undefined,
    };
    await upsertList('tasks', setTasks, updated);

    if (nextCompleted) {
      const log: HouseholdLog = {
        id: createId('tlog'),
        taskId: task.id,
        taskTitle: task.title,
        category: task.category,
        completedBy: completedBy || task.assignee || 'Anggota Keluarga',
        completedAt: nowIso,
      };
      await upsertList('taskLogs', setTaskLogs, log);
    }
  }, []);

  const saveInventoryItem = useCallback((item: InventoryItem) => upsertList('inventory', setInventory, item), []);
  const deleteInventoryItem = useCallback((id: string) => removeList('inventory', setInventory, id), []);

  const saveShoppingItem = useCallback((item: ShoppingItem) => upsertList('shopping', setShopping, item), []);
  const deleteShoppingItem = useCallback((id: string) => removeList('shopping', setShopping, id), []);

  const addInventoryToShopping = useCallback(
    async (item: InventoryItem) => {
      const needed = Math.max(1, item.minThreshold - item.quantity + 1);
      const shoppingItem: ShoppingItem = {
        id: createId('shop'),
        name: item.name,
        category: item.category === 'Kesehatan' ? 'Lainnya' : item.category,
        quantity: needed,
        unit: item.unit,
        estimatedPrice: 0,
        checked: false,
        linkedInventoryId: item.id,
        notes: `Restok dari Stok Rumah (${item.location || 'Rumah'})`,
        createdAt: new Date().toISOString(),
      };
      await upsertList('shopping', setShopping, shoppingItem);
      showToast(`${item.name} ditambahkan ke Daftar Belanja`);
    },
    [showToast]
  );

  const toggleShoppingItem = useCallback(async (item: ShoppingItem) => {
    const nextChecked = !item.checked;
    await upsertList('shopping', setShopping, { ...item, checked: nextChecked });
    if (nextChecked && item.linkedInventoryId) {
      setInventory((prev) => {
        const target = prev.find((inv) => inv.id === item.linkedInventoryId);
        if (!target) return prev;
        const updatedInv: InventoryItem = {
          ...target,
          quantity: target.quantity + item.quantity,
          updatedAt: new Date().toISOString(),
        };
        putInStore('inventory', updatedInv);
        return prev.map((inv) => (inv.id === updatedInv.id ? updatedInv : inv));
      });
    }
  }, []);

  const saveChildProfile = useCallback((c: ChildProfile) => upsertList('children', setChildren, c), []);
  const deleteChildProfile = useCallback(async (id: string) => {
    await removeList('children', setChildren, id);
    const linkedGrowth = growthRecords.filter((g) => g.childId === id);
    const linkedMile = milestones.filter((m) => m.childId === id);
    const linkedHealth = healthRecords.filter((h) => h.childId === id);
    await Promise.all([
      ...linkedGrowth.map((g) => removeList('growthRecords', setGrowthRecords, g.id)),
      ...linkedMile.map((m) => removeList('milestones', setMilestones, m.id)),
      ...linkedHealth.map((h) => removeList('healthRecords', setHealthRecords, h.id)),
    ]);
  }, [growthRecords, milestones, healthRecords]);

  const saveGrowthRecord = useCallback((r: ChildGrowthRecord) => upsertList('growthRecords', setGrowthRecords, r), []);
  const deleteGrowthRecord = useCallback((id: string) => removeList('growthRecords', setGrowthRecords, id), []);
  const saveMilestone = useCallback((m: ChildMilestone) => upsertList('milestones', setMilestones, m), []);
  const deleteMilestone = useCallback((id: string) => removeList('milestones', setMilestones, id), []);
  const saveHealthRecord = useCallback((r: ChildHealthRecord) => upsertList('healthRecords', setHealthRecords, r), []);
  const deleteHealthRecord = useCallback((id: string) => removeList('healthRecords', setHealthRecords, id), []);

  const saveTransaction = useCallback((tx: FinanceTransaction) => upsertList('transactions', setTransactions, tx), []);
  const deleteTransaction = useCallback((id: string) => removeList('transactions', setTransactions, id), []);
  const saveBudget = useCallback((b: FinanceBudget) => upsertList('budgets', setBudgets, b), []);
  const deleteBudget = useCallback((id: string) => removeList('budgets', setBudgets, id), []);

  const saveSavingsGoal = useCallback((g: SavingsGoal) => upsertList('savings', setSavings, g), []);
  const deleteSavingsGoal = useCallback(async (id: string) => {
    await removeList('savings', setSavings, id);
    const linked = savingsTx.filter((t) => t.goalId === id);
    await Promise.all(linked.map((t) => removeList('savingsTx', setSavingsTx, t.id)));
  }, [savingsTx]);

  const addSavingsTransaction = useCallback(async (tx: SavingsTransaction) => {
    await upsertList('savingsTx', setSavingsTx, tx);
    const goal = savings.find((g) => g.id === tx.goalId);
    if (goal) {
      const delta = tx.type === 'deposit' ? tx.amount : -tx.amount;
      const updatedGoal: SavingsGoal = {
        ...goal,
        currentAmount: Math.max(0, goal.currentAmount + delta),
      };
      await upsertList('savings', setSavings, updatedGoal);
    }
  }, [savings]);

  const saveInstallment = useCallback((item: InstallmentItem) => upsertList('installments', setInstallments, item), []);
  const deleteInstallment = useCallback(async (id: string) => {
    await removeList('installments', setInstallments, id);
    const linked = installmentPayments.filter((p) => p.installmentId === id);
    await Promise.all(linked.map((p) => removeList('installmentPayments', setInstallmentPayments, p.id)));
  }, [installmentPayments]);

  const recordInstallmentPayment = useCallback(async (payment: InstallmentPayment) => {
    await upsertList('installmentPayments', setInstallmentPayments, payment);
    const item = installments.find((i) => i.id === payment.installmentId);
    if (item) {
      const nextRemaining = Math.max(0, item.remainingObligation - payment.amount);
      const nextPaidMonths = Math.min(item.totalTenorMonths, item.paidMonths + 1);
      const [y, m] = (item.nextDueDate || getTodayIsoDate()).split('-').map(Number);
      const nextDate = new Date(y, m, Math.min(28, item.dueDayOfMonth || 1));
      const nextDueDate = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(
        nextDate.getDate()
      ).padStart(2, '0')}`;
      const updated: InstallmentItem = {
        ...item,
        remainingObligation: nextRemaining,
        paidMonths: nextPaidMonths,
        nextDueDate,
        status: nextRemaining === 0 ? 'Lunas' : 'Aktif',
      };
      await upsertList('installments', setInstallments, updated);
    }
  }, [installments]);

  const saveEvent = useCallback((event: CalendarEvent) => upsertList('events', setEvents, event), []);
  const deleteEvent = useCallback((id: string) => removeList('events', setEvents, id), []);

  const saveNote = useCallback((note: FamilyNote) => upsertList('notes', setNotes, note), []);
  const deleteNote = useCallback((id: string) => removeList('notes', setNotes, id), []);

  const saveTimelineMoment = useCallback((moment: TimelineMoment) => upsertList('timeline', setTimeline, moment), []);
  const deleteTimelineMoment = useCallback((id: string) => removeList('timeline', setTimeline, id), []);

  const saveHabit = useCallback((habit: HabitItem) => upsertList('habits', setHabits, habit), []);
  const deleteHabit = useCallback(async (id: string) => {
    await removeList('habits', setHabits, id);
    const linked = habitLogs.filter((l) => l.habitId === id);
    await Promise.all(linked.map((l) => removeList('habitLogs', setHabitLogs, l.id)));
  }, [habitLogs]);

  const toggleHabitLog = useCallback(
    async (habitId: string, date: string) => {
      const id = `${habitId}_${date}`;
      const existing = habitLogs.find((l) => l.id === id);
      const next: HabitLog = {
        id,
        habitId,
        date,
        completed: existing ? !existing.completed : true,
      };
      await upsertList('habitLogs', setHabitLogs, next);
    },
    [habitLogs]
  );

  const exportBackup = useCallback(() => exportFullDatabase(), []);

  const restoreBackup = useCallback(
    async (payload: NexusBackupPayload) => {
      await restoreFullDatabase(payload);
      await hydrateState();
      showToast('Data keluarga berhasil dipulihkan dari backup JSON.');
    },
    [hydrateState, showToast]
  );

  const resetAllData = useCallback(async () => {
    await clearAllNexusData();
    setProfile(null);
    setSettings(DEFAULT_SETTINGS);
    setTasks([]);
    setTaskLogs([]);
    setInventory([]);
    setShopping([]);
    setChildren([]);
    setGrowthRecords([]);
    setMilestones([]);
    setHealthRecords([]);
    setTransactions([]);
    setBudgets([]);
    setSavings([]);
    setSavingsTx([]);
    setInstallments([]);
    setInstallmentPayments([]);
    setEvents([]);
    setNotes([]);
    setTimeline([]);
    setHabits([]);
    setHabitLogs([]);
    setIsLocked(false);
    showToast('Semua data lokal telah dihapus.');
  }, [showToast]);

  return (
    <NexusContext.Provider
      value={{
        loading,
        activeMenu,
        setActiveMenu,
        isLocked,
        unlockWithPin,
        lockApp,
        toast,
        showToast,
        dismissToast,
        profile,
        settings,
        tasks,
        taskLogs,
        inventory,
        shopping,
        children,
        growthRecords,
        milestones,
        healthRecords,
        transactions,
        budgets,
        savings,
        savingsTx,
        installments,
        installmentPayments,
        events,
        notes,
        timeline,
        habits,
        habitLogs,
        saveProfile,
        saveSettings,
        saveTask,
        toggleTaskCompletion,
        deleteTask,
        saveInventoryItem,
        deleteInventoryItem,
        addInventoryToShopping,
        saveShoppingItem,
        toggleShoppingItem,
        deleteShoppingItem,
        saveChildProfile,
        deleteChildProfile,
        saveGrowthRecord,
        deleteGrowthRecord,
        saveMilestone,
        deleteMilestone,
        saveHealthRecord,
        deleteHealthRecord,
        saveTransaction,
        deleteTransaction,
        saveBudget,
        deleteBudget,
        saveSavingsGoal,
        deleteSavingsGoal,
        addSavingsTransaction,
        saveInstallment,
        deleteInstallment,
        recordInstallmentPayment,
        saveEvent,
        deleteEvent,
        saveNote,
        deleteNote,
        saveTimelineMoment,
        deleteTimelineMoment,
        saveHabit,
        deleteHabit,
        toggleHabitLog,
        exportBackup,
        restoreBackup,
        resetAllData,
      }}
    >
      {reactChildren}
    </NexusContext.Provider>
  );
};

export function useNexus(): NexusState {
  const ctx = useContext(NexusContext);
  if (!ctx) throw new Error('useNexus must be used within NexusProvider');
  return ctx;
}
