"use client";

import { useState } from "react";

export type DailyPoint = { day: string; views: number; visitors: number };

const fmtDay = (d: string, long = false) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: long ? "long" : "short", timeZone: "UTC", ...(long ? { weekday: "short" } : {}) });

// Daily visitors as bars (one series, so one colour and no legend). Hover a day for its numbers.
export function DailyChart({ data }: { data: DailyPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const W = 800;
  const H = 220;
  const pad = { top: 12, right: 8, bottom: 26, left: 36 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const max = Math.max(4, ...data.map((d) => d.visitors));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const slot = plotW / Math.max(data.length, 1);
  const barW = Math.max(2, Math.min(28, slot - 2)); // 2px surface gap between bars
  const y = (v: number) => pad.top + plotH - (v / top) * plotH;
  const labelEvery = Math.ceil(data.length / 8);
  const a = active !== null ? data[active] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Daily visitors" onMouseLeave={() => setActive(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke="#e7e5df" strokeWidth={1} />
            <text x={pad.left - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" className="fill-body text-[11px]">
              {t}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.left + i * slot + (slot - barW) / 2;
          const h = Math.max(0, pad.top + plotH - y(d.visitors));
          const r = Math.min(4, barW / 2, h);
          return (
            <g key={d.day}>
              {h > 0 && (
                <path
                  d={`M${x},${pad.top + plotH} V${pad.top + plotH - h + r} Q${x},${pad.top + plotH - h} ${x + r},${pad.top + plotH - h} H${x + barW - r} Q${x + barW},${pad.top + plotH - h} ${x + barW},${pad.top + plotH - h + r} V${pad.top + plotH} Z`}
                  fill="#012562"
                  opacity={active === null || active === i ? 1 : 0.35}
                />
              )}
              {/* Hit area bigger than the bar */}
              <rect x={pad.left + i * slot} y={pad.top} width={slot} height={plotH} fill="transparent" onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} tabIndex={-1} />
              {i % labelEvery === 0 && (
                <text x={pad.left + i * slot + slot / 2} y={H - 8} textAnchor="middle" className="fill-body text-[11px]">
                  {fmtDay(d.day)}
                </text>
              )}
            </g>
          );
        })}
        <line x1={pad.left} x2={W - pad.right} y1={pad.top + plotH} y2={pad.top + plotH} stroke="#cfccc4" strokeWidth={1} />
      </svg>
      {a && active !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-lg"
          style={{ left: `${((pad.left + active * slot + slot / 2) / W) * 100}%` }}
        >
          <p className="font-semibold text-ink">{fmtDay(a.day, true)}</p>
          <p className="mt-1">
            <span className="font-semibold text-ink">{a.visitors}</span> visitors
          </p>
          <p>
            <span className="font-semibold text-ink">{a.views}</span> page views
          </p>
        </div>
      )}
    </div>
  );
}

function niceStep(max: number) {
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}
