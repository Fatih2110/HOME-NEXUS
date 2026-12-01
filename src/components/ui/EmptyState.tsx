import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="rounded-2xl border border-dashed border-[#D8D1C4] dark:border-[#243452] bg-white/60 dark:bg-[#111B2E]/60 px-6 py-10 text-center">
      <div className="w-12 h-12 rounded-2xl bg-[#EEF4FB] dark:bg-[#182945] text-[#4B83C3] dark:text-[#6BA4E0] flex items-center justify-center mx-auto mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-[#0F2342] dark:text-[#F4F1EA]">{title}</h3>
      <p className="text-sm text-[#5A677D] dark:text-slate-400 max-w-md mx-auto mt-1.5 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold hover:bg-[#162D50] dark:hover:bg-[#5E94D1] transition-colors whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
