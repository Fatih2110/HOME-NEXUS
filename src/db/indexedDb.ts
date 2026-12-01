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
  NexusBackupPayload,
  SavingsGoal,
  SavingsTransaction,
  ShoppingItem,
  TimelineMoment,
} from '../types/nexus';

const DB_NAME = 'home_nexus_db';
const DB_VERSION = 1;

export const STORE_NAMES = [
  'meta',
  'tasks',
  'taskLogs',
  'inventory',
  'shopping',
  'children',
  'growthRecords',
  'milestones',
  'healthRecords',
  'transactions',
  'budgets',
  'savings',
  'savingsTx',
  'installments',
  'installmentPayments',
  'events',
  'notes',
  'timeline',
  'habits',
  'habitLogs',
] as const;

export type StoreName = (typeof STORE_NAMES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

export function openNexusDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      for (const storeName of STORE_NAMES) {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'id' });
        }
      }
    };

    req.onsuccess = () => {
      resolve(req.result);
    };

    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Gagal membuka IndexedDB'));
    };
  });

  return dbPromise;
}

export async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  const db = await openNexusDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result || []) as T[]);
    req.onerror = () => reject(req.error);
  });
}

export async function getFromStore<T>(storeName: StoreName, id: string): Promise<T | null> {
  const db = await openNexusDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(id);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function putInStore<T extends { id: string }>(storeName: StoreName, value: T): Promise<void> {
  const db = await openNexusDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteFromStore(storeName: StoreName, id: string): Promise<void> {
  const db = await openNexusDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAllNexusData() {
  const [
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
  ] = await Promise.all([
    getFromStore<FamilyProfile>('meta', 'primary'),
    getFromStore<AppSettings>('meta', 'settings'),
    getAllFromStore<HouseholdTask>('tasks'),
    getAllFromStore<HouseholdLog>('taskLogs'),
    getAllFromStore<InventoryItem>('inventory'),
    getAllFromStore<ShoppingItem>('shopping'),
    getAllFromStore<ChildProfile>('children'),
    getAllFromStore<ChildGrowthRecord>('growthRecords'),
    getAllFromStore<ChildMilestone>('milestones'),
    getAllFromStore<ChildHealthRecord>('healthRecords'),
    getAllFromStore<FinanceTransaction>('transactions'),
    getAllFromStore<FinanceBudget>('budgets'),
    getAllFromStore<SavingsGoal>('savings'),
    getAllFromStore<SavingsTransaction>('savingsTx'),
    getAllFromStore<InstallmentItem>('installments'),
    getAllFromStore<InstallmentPayment>('installmentPayments'),
    getAllFromStore<CalendarEvent>('events'),
    getAllFromStore<FamilyNote>('notes'),
    getAllFromStore<TimelineMoment>('timeline'),
    getAllFromStore<HabitItem>('habits'),
    getAllFromStore<HabitLog>('habitLogs'),
  ]);

  return {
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
  };
}

export async function exportFullDatabase(): Promise<NexusBackupPayload> {
  const data = await loadAllNexusData();
  return {
    app: 'HOME_NEXUS',
    version: DB_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export async function restoreFullDatabase(payload: NexusBackupPayload): Promise<void> {
  const db = await openNexusDb();
  const storeList = [...STORE_NAMES];
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeList, 'readwrite');
    for (const name of storeList) {
      tx.objectStore(name).clear();
    }

    const d = payload.data;
    if (d.profile) tx.objectStore('meta').put({ ...d.profile, id: 'primary' });
    if (d.settings) tx.objectStore('meta').put({ ...d.settings, id: 'settings' });

    const putArray = <T extends { id: string }>(store: StoreName, arr?: T[]) => {
      if (!Array.isArray(arr)) return;
      const os = tx.objectStore(store);
      for (const item of arr) {
        if (item && item.id) os.put(item);
      }
    };

    putArray('tasks', d.tasks);
    putArray('taskLogs', d.taskLogs);
    putArray('inventory', d.inventory);
    putArray('shopping', d.shopping);
    putArray('children', d.children);
    putArray('growthRecords', d.growthRecords);
    putArray('milestones', d.milestones);
    putArray('healthRecords', d.healthRecords);
    putArray('transactions', d.transactions);
    putArray('budgets', d.budgets);
    putArray('savings', d.savings);
    putArray('savingsTx', d.savingsTx);
    putArray('installments', d.installments);
    putArray('installmentPayments', d.installmentPayments);
    putArray('events', d.events);
    putArray('notes', d.notes);
    putArray('timeline', d.timeline);
    putArray('habits', d.habits);
    putArray('habitLogs', d.habitLogs);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Gagal merestore database'));
  });
}

export async function clearAllNexusData(): Promise<void> {
  const db = await openNexusDb();
  const storeList = [...STORE_NAMES];
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeList, 'readwrite');
    for (const name of storeList) {
      tx.objectStore(name).clear();
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
