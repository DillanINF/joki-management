"use client";

import React, { useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import type { ChartPoint } from "@/lib/analytics";
import { formatCompactIDR, formatIDR } from "@/lib/format";

interface RevenueChartProps {
  data: ChartPoint[];
  height?: number;
  emptyMessage?: string;
}

export function RevenueChart({
  data,
  height = 250,
  emptyMessage = "Belum ada data pendapatan pada periode ini.",
}: RevenueChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxValue = useMemo(() => {
    const peak = Math.max(...data.map((d) => d.totalRevenue), 0);
    if (peak <= 0) return 100_000;
    // Round up to a clean nice step
    const magnitude = Math.pow(10, Math.floor(Math.log10(peak)));
    return Math.ceil((peak * 1.15) / magnitude) * magnitude;
  }, [data]);

  const hasAnyRevenue = data.some((d) => d.totalRevenue > 0);

  if (data.length === 0 || !hasAnyRevenue) {
    return (
      <div className="flex h-[250px] flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E7EB] bg-[#F7F8FA]/60 px-4 text-center">
        <BarChart3 className="h-6 w-6 text-slate-400" />
        <p className="mt-2 text-xs font-medium text-slate-600">{emptyMessage}</p>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Tambahkan transaksi untuk melihat tren pendapatan secara otomatis.
        </p>
      </div>
    );
  }

  const width = 760;
  const padLeft = 64;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 34;
  const innerWidth = width - padLeft - padRight;
  const innerHeight = height - padTop - padBottom;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const barSlot = innerWidth / data.length;
  const barWidth = Math.max(6, Math.min(34, barSlot * 0.58));

  const labelStep =
    data.length <= 12 ? 1 : data.length <= 20 ? 2 : Math.ceil(data.length / 8);

  const hoveredPoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      {/* Hover summary bar */}
      <div className="mb-2 flex min-h-6 flex-wrap items-center justify-between gap-2 text-xs">
        {hoveredPoint ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-[#F7F8FA] px-3 py-1 border border-[#E5E7EB]">
            <span className="font-semibold text-[#172B4D]">
              {hoveredPoint.fullLabel}
            </span>
            <span className="tabular-nums font-semibold text-[#16845B]">
              {formatIDR(hoveredPoint.totalRevenue)}
            </span>
            <span className="text-slate-500">
              Lunas: <strong className="text-[#172B4D]">{formatIDR(hoveredPoint.paidRevenue)}</strong>
            </span>
            <span className="text-slate-500">
              ({hoveredPoint.count} transaksi)
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-slate-400">
            Arahkan kursor atau ketuk batang grafik untuk rincian pendapatan
          </span>
        )}
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#16845B]" />
            Sudah Dibayar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#172B4D]/30" />
            Belum Dibayar
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label="Grafik pendapatan"
        >
          {/* Horizontal grid lines & Y axis labels */}
          {yTicks.map((ratio) => {
            const val = maxValue * ratio;
            const y = padTop + innerHeight - ratio * innerHeight;
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeDasharray={ratio === 0 ? undefined : "3 3"}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] tabular-nums"
                >
                  {formatCompactIDR(val)}
                </text>
              </g>
            );
          })}

          {/* Stacked bars: Paid (Emerald) at bottom + Unpaid (Navy tint) on top */}
          {data.map((pt, idx) => {
            const xCenter = padLeft + idx * barSlot + barSlot / 2;
            const x = xCenter - barWidth / 2;
            const totalH = (pt.totalRevenue / maxValue) * innerHeight;
            const paidH = (pt.paidRevenue / maxValue) * innerHeight;
            const unpaidH = Math.max(0, totalH - paidH);
            const yTotalTop = padTop + innerHeight - totalH;
            const yPaidTop = padTop + innerHeight - paidH;
            const isHovered = hoveredIdx === idx;
            const showLabel =
              idx % labelStep === 0 || idx === data.length - 1;

            return (
              <g
                key={pt.key}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx(idx)}
                className="cursor-pointer"
              >
                {/* Invisible full-height hover column */}
                <rect
                  x={padLeft + idx * barSlot}
                  y={padTop}
                  width={barSlot}
                  height={innerHeight}
                  fill={isHovered ? "rgba(23, 43, 77, 0.035)" : "transparent"}
                  rx={4}
                />

                {/* Unpaid portion */}
                {unpaidH > 0 ? (
                  <rect
                    x={x}
                    y={yTotalTop}
                    width={barWidth}
                    height={unpaidH}
                    rx={paidH === 0 ? 4 : 0}
                    fill={isHovered ? "rgba(23, 43, 77, 0.45)" : "rgba(23, 43, 77, 0.28)"}
                  />
                ) : null}

                {/* Paid portion */}
                {paidH > 0 ? (
                  <rect
                    x={x}
                    y={yPaidTop}
                    width={barWidth}
                    height={paidH}
                    rx={3}
                    fill={isHovered ? "#126e4b" : "#16845B"}
                  />
                ) : null}

                {showLabel ? (
                  <text
                    x={xCenter}
                    y={height - 10}
                    textAnchor="middle"
                    className={`text-[10px] ${
                      isHovered
                        ? "fill-[#172B4D] font-semibold"
                        : "fill-slate-400"
                    }`}
                  >
                    {pt.label}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
