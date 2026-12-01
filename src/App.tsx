import React from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { MobileNav } from './components/layout/MobileNav';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { OnboardingWizard } from './components/onboarding/OnboardingWizard';
import { PinLockScreen } from './components/onboarding/PinLockScreen';
import { OfflineIndicator } from './components/ui/OfflineIndicator';
import { CalendarView } from './components/views/CalendarView';
import { ChildGrowthView } from './components/views/ChildGrowthView';
import { ChildHealthView } from './components/views/ChildHealthView';
import { DashboardView } from './components/views/DashboardView';
import { FinanceView } from './components/views/FinanceView';
import { HabitsView } from './components/views/HabitsView';
import { HouseholdView } from './components/views/HouseholdView';
import { InstallmentsView } from './components/views/InstallmentsView';
import { InventoryView } from './components/views/InventoryView';
import { NotesView } from './components/views/NotesView';
import { ReportsView } from './components/views/ReportsView';
import { SavingsView } from './components/views/SavingsView';
import { SettingsView } from './components/views/SettingsView';
import { ShoppingView } from './components/views/ShoppingView';
import { TimelineView } from './components/views/TimelineView';
import { NexusProvider, useNexus } from './context/NexusContext';

const ActiveScreen: React.FC = () => {
  const { activeMenu } = useNexus();

  switch (activeMenu) {
    case 'dashboard':
      return <DashboardView />;
    case 'rumah-tangga':
      return <HouseholdView />;
    case 'stok-rumah':
      return <InventoryView />;
    case 'daftar-belanja':
      return <ShoppingView />;
    case 'perkembangan-anak':
      return <ChildGrowthView />;
    case 'kesehatan-anak':
      return <ChildHealthView />;
    case 'keuangan':
      return <FinanceView />;
    case 'tabungan':
      return <SavingsView />;
    case 'cicilan':
      return <InstallmentsView />;
    case 'kalender':
      return <CalendarView />;
    case 'catatan':
      return <NotesView />;
    case 'timeline':
      return <TimelineView />;
    case 'habit':
      return <HabitsView />;
    case 'laporan':
      return <ReportsView />;
    case 'pengaturan':
      return <SettingsView />;
    default:
      return <DashboardView />;
  }
};

const AppShell: React.FC = () => {
  const { loading, profile, isLocked, toast, dismissToast } = useNexus();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#0A111E] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="font-display font-bold text-lg text-[#0F2342] dark:text-[#F4F1EA]">
            HOME NEXUS
          </div>
          <div className="text-xs text-[#5A677D] dark:text-slate-400">
            Memuat data keluarga...
          </div>
        </div>
      </div>
    );
  }

  if (!profile || !profile.onboardingCompleted) {
    return <OnboardingWizard />;
  }

  if (isLocked) {
    return <PinLockScreen />;
  }

  return (
    <div className="min-h-screen flex bg-[#FAF8F4] dark:bg-[#0A111E] text-[#0F2342] dark:text-[#F4F1EA]">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          <ActiveScreen />
        </main>
      </div>
      <MobileNav />
      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold shadow-lg border ${
            toast.tone === 'error'
              ? 'bg-red-600 border-red-700 text-white'
              : 'bg-[#0F2342] border-[#1E365C] text-white dark:bg-[#4B83C3] dark:border-[#5E94D1]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Tutup notifikasi"
            className="p-0.5 hover:opacity-80"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <NexusProvider>
      <AppShell />
    </NexusProvider>
  );
}
