import {
  Baby,
  BarChart3,
  CalendarDays,
  Camera,
  CheckSquare,
  CreditCard,
  Flame,
  HeartPulse,
  Home,
  LayoutDashboard,
  NotebookPen,
  Package,
  PiggyBank,
  Settings,
  ShoppingCart,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { MenuId } from '../types/nexus';

export interface NavItemConfig {
  id: MenuId;
  label: string;
  shortLabel: string;
  group: 'Utama' | 'Rumah & Belanja' | 'Anak & Kesehatan' | 'Keuangan & Aset' | 'Keluarga' | 'Sistem';
  icon: LucideIcon;
  subtitle: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Beranda',
    group: 'Utama',
    icon: LayoutDashboard,
    subtitle: 'Ringkasan aktivitas, agenda, dan kondisi keluarga hari ini',
  },
  {
    id: 'rumah-tangga',
    label: 'Rumah Tangga',
    shortLabel: 'Rumah',
    group: 'Rumah & Belanja',
    icon: Home,
    subtitle: 'Jadwal membersihkan, mencuci, memasak, dan riwayat tugas',
  },
  {
    id: 'stok-rumah',
    label: 'Stok Rumah',
    shortLabel: 'Stok',
    group: 'Rumah & Belanja',
    icon: Package,
    subtitle: 'Pantau persediaan bahan pokok dan kebutuhan rumah tangga',
  },
  {
    id: 'daftar-belanja',
    label: 'Daftar Belanja',
    shortLabel: 'Belanja',
    group: 'Rumah & Belanja',
    icon: ShoppingCart,
    subtitle: 'Daftar belanja terencana dengan estimasi total otomatis',
  },
  {
    id: 'perkembangan-anak',
    label: 'Perkembangan Anak',
    shortLabel: 'Tumbuh',
    group: 'Anak & Kesehatan',
    icon: Baby,
    subtitle: 'Profil anak, kurva pertumbuhan, dan catatan milestone',
  },
  {
    id: 'kesehatan-anak',
    label: 'Kesehatan Anak',
    shortLabel: 'Sehat',
    group: 'Anak & Kesehatan',
    icon: HeartPulse,
    subtitle: 'Jadwal imunisasi, pemeriksaan, vitamin, dan catatan non-diagnostik',
  },
  {
    id: 'keuangan',
    label: 'Keuangan',
    shortLabel: 'Keuangan',
    group: 'Keuangan & Aset',
    icon: Wallet,
    subtitle: 'Pemasukan, pengeluaran, anggaran bulanan, dan arus kas',
  },
  {
    id: 'tabungan',
    label: 'Tabungan',
    shortLabel: 'Tabungan',
    group: 'Keuangan & Aset',
    icon: PiggyBank,
    subtitle: 'Target dana darurat, pendidikan, liburan, dan riwayat setoran',
  },
  {
    id: 'cicilan',
    label: 'Cicilan',
    shortLabel: 'Cicilan',
    group: 'Keuangan & Aset',
    icon: CreditCard,
    subtitle: 'Pantau jatuh tempo, sisa kewajiban, dan riwayat pembayaran',
  },
  {
    id: 'kalender',
    label: 'Kalender Keluarga',
    shortLabel: 'Kalender',
    group: 'Keluarga',
    icon: CalendarDays,
    subtitle: 'Agenda harian, mingguan, bulanan, jadwal anak, dan tagihan',
  },
  {
    id: 'catatan',
    label: 'Catatan Keluarga',
    shortLabel: 'Catatan',
    group: 'Keluarga',
    icon: NotebookPen,
    subtitle: 'Catatan pribadi, ide rumah tangga, dan dokumentasi penting',
  },
  {
    id: 'timeline',
    label: 'Family Timeline',
    shortLabel: 'Timeline',
    group: 'Keluarga',
    icon: Camera,
    subtitle: 'Jejak foto dan momen berharga keluarga berdasarkan tanggal',
  },
  {
    id: 'habit',
    label: 'Habit Tracker',
    shortLabel: 'Habit',
    group: 'Keluarga',
    icon: Flame,
    subtitle: 'Kebiasaan positif harian dan statistik konsistensi keluarga',
  },
  {
    id: 'laporan',
    label: 'Laporan',
    shortLabel: 'Laporan',
    group: 'Sistem',
    icon: BarChart3,
    subtitle: 'Laporan menyeluruh beserta ekspor CSV dan PDF',
  },
  {
    id: 'pengaturan',
    label: 'Pengaturan',
    shortLabel: 'Setelan',
    group: 'Sistem',
    icon: Settings,
    subtitle: 'Profil keluarga, keamanan PIN, tema, backup, dan PWA',
  },
];

export const NAV_GROUPS: Array<NavItemConfig['group']> = [
  'Utama',
  'Rumah & Belanja',
  'Anak & Kesehatan',
  'Keuangan & Aset',
  'Keluarga',
  'Sistem',
];

export const MOBILE_PRIMARY_TABS: MenuId[] = [
  'dashboard',
  'rumah-tangga',
  'keuangan',
  'kalender',
];

export { CheckSquare };
