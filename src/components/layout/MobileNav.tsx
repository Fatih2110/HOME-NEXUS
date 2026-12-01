import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import { MOBILE_PRIMARY_TABS, NAV_GROUPS, NAV_ITEMS } from '../../utils/navigation';
import { PWAInstallButton } from '../ui/PWAInstallButton';

export const MobileNav: React.FC = () => {
  const { activeMenu, setActiveMenu } = useNexus();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const primaryItems = MOBILE_PRIMARY_TABS.map((id) => NAV_ITEMS.find((n) => n.id === id)!);

  const handleSelect = (id: (typeof NAV_ITEMS)[number]['id']) => {
    setActiveMenu(id);
    setDrawerOpen(false);
  };

  return (
    <>
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0D1627]/95 backdrop-blur-md border-t border-[#E6E1D6] dark:border-[#1E2D47] pb-safe no-print"
        aria-label="Navigasi bawah"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const active = activeMenu === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'text-[#0F2342] dark:text-[#6BA4E0] font-semibold'
                    : 'text-[#5A677D] dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-[64px]">{item.shortLabel}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka semua menu"
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
              !MOBILE_PRIMARY_TABS.includes(activeMenu)
                ? 'text-[#0F2342] dark:text-[#6BA4E0] font-semibold'
                : 'text-[#5A677D] dark:text-slate-400'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span>Menu</span>
          </button>
        </div>
      </nav>

      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#0F2342]/45 dark:bg-black/65 backdrop-blur-xs flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Semua menu HOME NEXUS"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white dark:bg-[#111B2E] border-t border-[#E6E1D6] dark:border-[#1E2D47] p-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#EFECE4] dark:border-[#1E2D47]">
              <div>
                <div className="font-display font-bold text-base text-[#0F2342] dark:text-[#F4F1EA]">
                  Semua Menu HOME NEXUS
                </div>
                <div className="text-xs text-[#5A677D] dark:text-slate-400">
                  Pilih modul pusat kendali keluarga
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A677D] dark:text-slate-300 hover:bg-[#FAF8F4] dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group}>
                  <div className="text-xs font-semibold text-[#5A677D] dark:text-slate-400 mb-2">
                    {group}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                      const Icon = item.icon;
                      const active = activeMenu === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelect(item.id)}
                          className={`min-h-[48px] flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[#0F2342] border-[#0F2342] text-white dark:bg-[#4B83C3] dark:border-[#4B83C3]'
                              : 'bg-[#FAF8F4] dark:bg-[#16233B] border-[#E6E1D6] dark:border-[#243452] text-[#0F2342] dark:text-slate-200'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="pt-2">
                <PWAInstallButton compact />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
