"use client";

import { formatIDR } from "@/lib/format";

export interface BreakdownItem {
  id: string;
  label: string;
  sublabel?: string;
  count: number;
  amount: number;
}

interface HorizontalBreakdownChartProps {
  items: BreakdownItem[];
  emptyText?: string;
  accentColor?: "emerald" | "navy";
}

export function HorizontalBreakdownChart({
  items,
  emptyText = "Belum ada data untuk ditampilkan.",
  accentColor = "emerald",
}: HorizontalBreakdownChartProps) {
  const nonZero = items.filter((item) => item.amount > 0 || item.count > 0);
  const maxAmount = Math.max(...nonZero.map((i) => i.amount), 1);

  if (nonZero.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-[#E5E7EB] bg-[#F7F8FA]/50 px-4 text-center text-xs text-slate-500">
        {emptyText}
      </div>
    );
  }

  const barBg =
    accentColor === "emerald" ? "bg-[#16845B]" : "bg-[#172B4D]";

  return (
    <div className="space-y-3.5">
      {nonZero.slice(0, 8).map((item) => {
        const pct = Math.max(4, Math.round((item.amount / maxAmount) * 100));
        return (
          <div key={item.id} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="font-medium text-[#172B4D] truncate block">
                  {item.label}
                </span>
                {item.sublabel ? (
                  <span className="text-[11px] text-slate-400">
                    {item.sublabel}
                  </span>
                ) : null}
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <span className="font-semibold text-[#172B4D]">
                  {formatIDR(item.amount)}
                </span>
                <span className="ml-1.5 text-[11px] text-slate-400">
                  ({item.count})
                </span>
              </div>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${barBg} transition-all`}
                style={{ width: `${item.amount === 0 ? 0 : pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
