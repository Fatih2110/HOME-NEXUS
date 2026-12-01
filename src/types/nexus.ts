export type MenuId =
  | 'dashboard'
  | 'rumah-tangga'
  | 'stok-rumah'
  | 'daftar-belanja'
  | 'perkembangan-anak'
  | 'kesehatan-anak'
  | 'keuangan'
  | 'tabungan'
  | 'cicilan'
  | 'kalender'
  | 'catatan'
  | 'timeline'
  | 'habit'
  | 'laporan'
  | 'pengaturan';

export interface FamilyMember {
  id: string;
  name: string;
  role: 'Ayah' | 'Ibu' | 'Anak' | 'Kakek/Nenek' | 'Asisten' | 'Lainnya';
  birthDate?: string;
}

export interface FamilyProfile {
  id: 'primary';
  familyName: string;
  city?: string;
  motto?: string;
  members: FamilyMember[];
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  id: 'settings';
  theme: 'light' | 'dark' | 'system';
  pinEnabled: boolean;
  pinCode: string;
  notificationsEnabled: boolean;
  currency: string;
}

export type TaskCategory = 'Kebersihan' | 'Mencuci' | 'Memasak' | 'Perawatan' | 'Belanja' | 'Lainnya';
export type TaskFrequency = 'Sekali' | 'Harian' | 'Mingguan' | 'Bulanan';

export interface HouseholdTask {
  id: string;
  title: string;
  category: TaskCategory;
  assignee: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string;
  frequency: TaskFrequency;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface HouseholdLog {
  id: string;
  taskId: string;
  taskTitle: string;
  category: TaskCategory;
  completedBy: string;
  completedAt: string; // ISO
}

export type InventoryCategory = 'Sembako' | 'Dapur' | 'Bayi & Anak' | 'Kebersihan' | 'Kesehatan' | 'Lainnya';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  quantity: number;
  unit: string;
  minThreshold: number;
  location?: string;
  updatedAt: string;
}

export type ShoppingCategory = 'Sembako' | 'Dapur' | 'Bayi & Anak' | 'Kebersihan' | 'Rumah Tangga' | 'Lainnya';

export interface ShoppingItem {
  id: string;
  name: string;
  category: ShoppingCategory;
  quantity: number;
  unit: string;
  estimatedPrice: number; // price per unit
  checked: boolean;
  linkedInventoryId?: string;
  notes?: string;
  createdAt: string;
}

export interface ChildProfile {
  id: string;
  name: string;
  gender: 'L' | 'P';
  birthDate: string; // YYYY-MM-DD
  bloodType?: string;
  notes?: string;
  createdAt: string;
}

export interface ChildGrowthRecord {
  id: string;
  childId: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  heightCm: number;
  headCircumferenceCm?: number;
  notes?: string;
}

export type MilestoneDomain = 'Motorik' | 'Bahasa' | 'Sosial' | 'Emosional' | 'Kognitif';

export interface ChildMilestone {
  id: string;
  childId: string;
  domain: MilestoneDomain;
  title: string;
  achieved: boolean;
  achievedDate?: string;
  notes?: string;
}

export type HealthRecordType = 'Imunisasi' | 'Pemeriksaan' | 'Vitamin' | 'Catatan Kesehatan';

export interface ChildHealthRecord {
  id: string;
  childId: string;
  type: HealthRecordType;
  title: string;
  date: string; // YYYY-MM-DD
  nextReminderDate?: string; // YYYY-MM-DD
  providerOrDose?: string;
  completed: boolean;
  notes?: string;
}

export type TransactionType = 'income' | 'expense';

export interface FinanceTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  description: string;
  memberName?: string;
  createdAt: string;
}

export interface FinanceBudget {
  id: string;
  category: string;
  monthKey: string; // YYYY-MM
  limitAmount: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  category: 'Dana Darurat' | 'Pendidikan Anak' | 'Liburan' | 'Rumah' | 'Kendaraan' | 'Lainnya';
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  notes?: string;
  createdAt: string;
}

export interface SavingsTransaction {
  id: string;
  goalId: string;
  type: 'deposit' | 'withdraw';
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface InstallmentItem {
  id: string;
  name: string;
  lender?: string;
  monthlyAmount: number;
  totalTenorMonths: number;
  paidMonths: number;
  totalObligation: number;
  remainingObligation: number;
  dueDayOfMonth: number; // 1-31
  nextDueDate: string; // YYYY-MM-DD
  status: 'Aktif' | 'Lunas';
  notes?: string;
}

export interface InstallmentPayment {
  id: string;
  installmentId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
}

export type EventCategory = 'Keluarga' | 'Anak' | 'Rumah Tangga' | 'Keuangan' | 'Kesehatan' | 'Lainnya';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  category: EventCategory;
  memberName?: string;
  description?: string;
}

export type NoteCategory = 'Pribadi' | 'Ide' | 'Dokumentasi' | 'Resep & Rumah' | 'Lainnya';

export interface FamilyNote {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  pinned: boolean;
  updatedAt: string;
}

export interface TimelineMoment {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  description: string;
  memberNames?: string;
  photoDataUrl?: string;
  createdAt: string;
}

export interface HabitItem {
  id: string;
  name: string;
  category: 'Kesehatan' | 'Ibadah' | 'Belajar' | 'Kebersihan' | 'Keuangan' | 'Keluarga';
  memberName: string;
  targetPerWeek: number;
  createdAt: string;
}

export interface HabitLog {
  id: string; // `${habitId}_${date}`
  habitId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
}

export interface NexusBackupPayload {
  app: 'HOME_NEXUS';
  version: number;
  exportedAt: string;
  data: {
    profile: FamilyProfile | null;
    settings: AppSettings | null;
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
  };
}
