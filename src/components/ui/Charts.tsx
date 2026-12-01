import React, { useState } from 'react';
import { formatCurrency, formatDateId } from '../../utils/formatters';

interface CashflowPoint {
  label: string;
  monthKey: string;
  income: number;
  expense: number;
}

export const CashflowBarChart: React.FC<{ data: CashflowPoint[]; currency?: string }> = ({
  data,
  currency = 'IDR',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const hasAnyData = data.some((d) => d.income > 0 || d.expense > 0);

  if (!hasAnyData) {
    return (
      <div className="h-52 flex items-center justify-center text-sm text-[#5A677D] dark:text-slate-400 border border-dashed border-[#E6E1D6] dark:border-[#243452] rounded-xl">
        Belum ada transaksi untuk ditampilkan pada grafik arus kas.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-[#5A677D] dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0F2342] dark:bg-[#6BA4E0]" />
            Pemasukan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#7BA7D7] dark:bg-[#3B6496]" />
            Pengeluaran
          </span>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <span className="font-mono tabular-nums text-[#0F2342] dark:text-[#F4F1EA]">
            {data[hoveredIdx].label}: +{formatCurrency(data[hoveredIdx].income, currency)} / -
            {formatCurrency(data[hoveredIdx].expense, currency)}
          </span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox="0 0 600 200" className="w-full h-48 min-w-[360px]" role="img" aria-label="Grafik arus kas bulanan">
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = 165 - ratio * 135;
            return (
              <line
                key={ratio}
                x1="20"
                y1={y}
                x2="585"
                y2={y}
                stroke="currentColor"
                className="text-[#EAE4D8] dark:text-[#1E2D47]"
                strokeDasharray="3 3"
              />
            );
          })}
          <line x1="20" y1="165" x2="585" y2="165" stroke="currentColor" className="text-[#D8D1C4] dark:text-[#2A3B5C]" />

          {data.map((d, i) => {
            const groupW = 540 / Math.max(1, data.length);
            const xCenter = 35 + i * groupW + groupW / 2;
            const barW = Math.min(22, groupW * 0.28);
            const incH = (d.income / maxVal) * 135;
            const expH = (d.expense / maxVal) * 135;
            const isHovered = hoveredIdx === i;

            return (
              <g
                key={d.monthKey}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={xCenter - barW - 3}
                  y={165 - incH}
                  width={barW}
                  height={d.income > 0 ? Math.max(4, incH) : 0}
                  rx="4"
                  className={
                    isHovered
                      ? 'fill-[#1B3A6B] dark:fill-[#88B8EA] transition-colors'
                      : 'fill-[#0F2342] dark:fill-[#6BA4E0] transition-colors'
                  }
                />
                <rect
                  x={xCenter + 3}
                  y={165 - expH}
                  width={barW}
                  height={d.expense > 0 ? Math.max(4, expH) : 0}
                  rx="4"
                  className={
                    isHovered
                      ? 'fill-[#5E94D1] dark:fill-[#4B83C3] transition-colors'
                      : 'fill-[#8FB6E2] dark:fill-[#31547F] transition-colors'
                  }
                />
                <text
                  x={xCenter}
                  y="186"
                  textAnchor="middle"
                  className="text-[11px] fill-[#5A677D] dark:fill-slate-400 font-medium"
                >
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

interface GrowthPoint {
  id: string;
  date: string;
  weightKg: number;
  heightCm: number;
}

export const ChildGrowthLineChart: React.FC<{ records: GrowthPoint[]; metric: 'weight' | 'height' }> = ({
  records,
  metric,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));

  if (sorted.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-sm text-[#5A677D] dark:text-slate-400 border border-dashed border-[#E6E1D6] dark:border-[#243452] rounded-xl">
        Belum ada catatan pengukuran untuk membuat grafik pertumbuhan.
      </div>
    );
  }

  const values = sorted.map((r) => (metric === 'weight' ? r.weightKg : r.heightCm));
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(1, maxVal - minVal);
  const padMin = Math.max(0, minVal - span * 0.2);
  const padMax = maxVal + span * 0.2;
  const padSpan = Math.max(1, padMax - padMin);

  const coords = sorted.map((r, idx) => {
    const val = metric === 'weight' ? r.weightKg : r.heightCm;
    const x = sorted.length === 1 ? 300 : 45 + (idx / (sorted.length - 1)) * 510;
    const y = 155 - ((val - padMin) / padSpan) * 120;
    return { x, y, val, date: r.date };
  });

  const pathD = coords.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaD =
    coords.length > 1
      ? `${pathD} L ${coords[coords.length - 1].x} 165 L ${coords[0].x} 165 Z`
      : '';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-[#5A677D] dark:text-slate-400">
        <span>{metric === 'weight' ? 'Berat Badan (kg)' : 'Tinggi Badan (cm)'}</span>
        {hoverIdx !== null && coords[hoverIdx] && (
          <span className="font-mono tabular-nums text-[#0F2342] dark:text-[#F4F1EA]">
            {formatDateId(coords[hoverIdx].date)}: {coords[hoverIdx].val}{' '}
            {metric === 'weight' ? 'kg' : 'cm'}
          </span>
        )}
      </div>
      <svg viewBox="0 0 600 190" className="w-full h-48" role="img" aria-label="Grafik pertumbuhan anak">
        {[0, 0.5, 1].map((r) => {
          const y = 155 - r * 120;
          const labelVal = (padMin + r * padSpan).toFixed(1);
          return (
            <g key={r}>
              <line x1="40" y1={y} x2="570" y2={y} stroke="currentColor" className="text-[#EAE4D8] dark:text-[#1E2D47]" strokeDasharray="3 3" />
              <text x="6" y={y + 4} className="text-[10px] fill-[#5A677D] dark:fill-slate-400 font-mono">
                {labelVal}
              </text>
            </g>
          );
        })}
        {areaD && <path d={areaD} className="fill-[#4B83C3]/15 dark:fill-[#6BA4E0]/15" />}
        {coords.length > 1 && (
          <path d={pathD} fill="none" strokeWidth="2.5" className="stroke-[#0F2342] dark:stroke-[#6BA4E0]" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {coords.map((pt, i) => (
          <g
            key={pt.date + i}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={pt.x} cy={pt.y} r="10" fill="transparent" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoverIdx === i ? 6 : 4.5}
              className="fill-[#4B83C3] stroke-white dark:stroke-[#111B2E]"
              strokeWidth="2"
            />
            <text
              x={pt.x}
              y="180"
              textAnchor="middle"
              className="text-[10px] fill-[#5A677D] dark:fill-slate-400"
            >
              {pt.date.slice(5)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export const HabitConsistencyChart: React.FC<{
  data: Array<{ name: string; rate: number }>;
}> = ({ data }) => {
  if (data.length === 0) {
    return (
      <div className="h-40 flex items-center justify-center text-sm text-[#5A677D] dark:text-slate-400 border border-dashed border-[#E6E1D6] dark:border-[#243452] rounded-xl">
        Tambahkan kebiasaan untuk melihat statistik konsistensi 30 hari.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((row) => (
        <div key={row.name} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#0F2342] dark:text-[#F4F1EA] truncate max-w-[70%]">
              {row.name}
            </span>
            <span className="font-mono tabular-nums text-[#5A677D] dark:text-slate-400">
              {row.rate}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#EFECE4] dark:bg-[#1E2D47] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#4B83C3] dark:bg-[#6BA4E0] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, row.rate))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
