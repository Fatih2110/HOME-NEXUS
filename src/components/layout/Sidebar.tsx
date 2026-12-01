import React from 'react';
import { Lock } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import { getLowStockItems } from '../../utils/calculations';
import { NAV_GROUPS, NAV_ITEMS } from '../../utils/navigation';
import { PWAInstallButton } from '../ui/PWAInstallButton';

export const Sidebar: React.FC = () => {
  const { activeMenu, setActiveMenu, profile, inventory, settings, lockApp } = useNexus();
  const stockAlerts = getLowStockItems(inventory).alertCount;

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-68 shrink-0 border-r border-[#E6E1D6] dark:border-[#1E2D47] bg-white dark:bg-[#0D1627] h-screen sticky top-0 no-print">
      <div className="px-5 py-5 border-b border-[#EFECE4] dark:border-[#1E2D47]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#0F2342] dark:bg-[#1B3358] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none" aria-hidden="true">
              <path
                d="M16 5L5 14V26C5 26.55 5.45 27 6 27H26C26.55 27 27 26.55 27 26V14L16 5Z"
                stroke="#FAF8F4"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <circle cx="16" cy="17" r="2.8" fill="#6BA4E0" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm tracking-wide text-[#0F2342] dark:text-[#F4F1EA] truncate">
              HOME NEXUS
            </div>
            <div className="text-[11px] text-[#5A677D] dark:text-slate-400 truncate">
              {profile?.familyName || 'Family Life Manager'}
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-3.5" aria-label="Navigasi utama">
        {NAV_GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group);
          return (
            <div key={group}>
              <div className="px-3 mb-1 text-[11px] font-semibold text-[#6F7C91] dark:text-slate-400">
                {group}
              </div>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeMenu === item.id;
                  const showStockCount = item.id === 'stok-rumah' && stockAlerts > 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveMenu(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full min-h-[36px] flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-xl text-[13px] font-medium transition-colors text-left ${
                        active
                          ? 'bg-[#0F2342] text-white dark:bg-[#4B83C3] dark:text-white'
                          : 'text-[#344259] dark:text-slate-300 hover:bg-[#FAF8F4] dark:hover:bg-[#16233B]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {showStockCount && (
                        <span
                          className={`text-[11px] font-mono tabular-nums ${
                            active ? 'text-white/90' : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {stockAlerts}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3.5 border-t border-[#EFECE4] dark:border-[#1E2D47] space-y-2">
        <PWAInstallButton compact />
        {settings.pinEnabled && settings.pinCode && (
          <button
            type="button"
            onClick={lockApp}
            className="min-h-[40px] w-full flex items-center justify-center gap-2 rounded-xl border border-[#E6E1D6] dark:border-[#243452] px-3 py-2 text-xs font-medium text-[#344259] dark:text-slate-300 hover:bg-[#FAF8F4] dark:hover:bg-[#16233B] transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Kunci Layar</span>
          </button>
        )}
      </div>
    </aside>
  );
};
