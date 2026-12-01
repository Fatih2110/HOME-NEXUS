import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import { NAV_ITEMS } from '../../utils/navigation';

export const TopBar: React.FC = () => {
  const { activeMenu, settings, saveSettings, profile } = useNexus();
  const current = NAV_ITEMS.find((n) => n.id === activeMenu) || NAV_ITEMS[0];
  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleTheme = () => {
    saveSettings({
      ...settings,
      theme: isDark ? 'light' : 'dark',
    });
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F4]/92 dark:bg-[#0A111E]/92 backdrop-blur-md border-b border-[#E6E1D6] dark:border-[#1E2D47] px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 no-print">
      <div className="min-w-0 flex items-center gap-3">
        <span className="lg:hidden font-display font-bold text-sm tracking-wide text-[#0F2342] dark:text-[#F4F1EA] whitespace-nowrap">
          HOME NEXUS
        </span>
        <span className="lg:hidden text-[#C7BFA9] dark:text-slate-600" aria-hidden="true">
          ·
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-base sm:text-lg font-bold text-[#0F2342] dark:text-[#F4F1EA] truncate">
            {current.label}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {profile?.familyName && (
          <span className="hidden md:inline text-xs font-medium text-[#5A677D] dark:text-slate-400 whitespace-nowrap">
            {profile.familyName}
          </span>
        )}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          className="min-h-[44px] min-w-[44px] sm:px-3.5 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-white dark:bg-[#111B2E] text-xs font-medium text-[#0F2342] dark:text-slate-200 hover:bg-[#FAF8F4] dark:hover:bg-[#16233B] transition-colors whitespace-nowrap"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#0F2342]" />}
          <span className="hidden sm:inline">{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
        </button>
      </div>
    </header>
  );
};
