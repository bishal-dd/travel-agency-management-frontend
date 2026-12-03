"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Table2, LineChart as LineIcon } from "lucide-react";

/**
 * Small dependency-free SVG charts for the admin analytics page.
 * Colours come from a validated categorical palette (slot 1 blue, slot 2
 * orange); text always uses the text inks, never the series colour.
 */
export const SERIES = ["#257de0", "#f47230"] as const;

const H = 220;
const M = { top: 12, right: 16, bottom: 28 };

/** Room for the widest y label ("Nu 37.5k" needs more than "20"). */
function axisLeft(max: number, format: (v: number) => string) {
  const widest = Math.max(
    ...[0, 1, 2, 3, 4].map((i) => format((max / 4) * i).length),
  );
  return Math.max(32, Math.ceil(widest * 6.6) + 14);
}
const GRID = "#e4e4e7";
const AXIS_TEXT = "#71717a";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setW(Math.floor(e.contentRect.width)),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Round the top of the axis up to 1, 2 or 5 × 10ⁿ. */
function niceMax(v: number) {
  if (v <= 0) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const f = v / p;
  const n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  const max = n * p;
  // Four whole-number steps for counts.
  return max < 4 ? 4 : max;
}

/** Show at most ~6 x labels, always including the last. */
function tickEvery(n: number, width: number) {
  const fit = Math.max(2, Math.floor(width / 80));
  return Math.max(1, Math.ceil(n / fit));
}

function Tooltip({
  x,
  width,
  title,
  rows,
}: {
  x: number;
  width: number;
  title: string;
  rows: { label: string; value: string; color?: string }[];
}) {
  const left = Math.min(Math.max(x - 80, 0), Math.max(width - 160, 0));
  return (
    <div
      className="pointer-events-none absolute top-0 z-10 w-40 rounded-lg bg-white px-3 py-2 text-xs shadow-md ring-1 ring-zinc-200"
      style={{ left }}
    >
      <p className="text-zinc-500">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="mt-1 flex items-center gap-2">
          {r.color && (
            <span
              className="h-0.5 w-3 shrink-0 rounded-full"
              style={{ background: r.color }}
              aria-hidden="true"
            />
          )}
          <strong className="font-semibold text-zinc-900 tabular-nums">
            {r.value}
          </strong>
          <span className="truncate text-zinc-500">{r.label}</span>
        </p>
      ))}
    </div>
  );
}

function YAxis({
  max,
  left,
  innerW,
  format,
}: {
  max: number;
  left: number;
  innerW: number;
  format: (v: number) => string;
}) {
  const innerH = H - M.top - M.bottom;
  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => {
        const v = (max / 4) * i;
        const y = M.top + innerH - (innerH * i) / 4;
        return (
          <g key={i}>
            <line
              x1={left}
              x2={left + innerW}
              y1={y}
              y2={y}
              stroke={GRID}
              strokeWidth={1}
              strokeDasharray={i === 0 ? undefined : "2 4"}
            />
            <text
              x={left - 8}
              y={y}
              dy="0.32em"
              textAnchor="end"
              fontSize={11}
              fill={AXIS_TEXT}
              className="tabular-nums"
            >
              {format(v)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function XLabels({
  labels,
  xAt,
  innerW,
}: {
  labels: string[];
  xAt: (i: number) => number;
  innerW: number;
}) {
  const every = tickEvery(labels.length, innerW);
  return (
    <g>
      {labels.map((l, i) =>
        (labels.length - 1 - i) % every === 0 ? (
          <text
            key={i}
            x={xAt(i)}
            y={H - 8}
            textAnchor="middle"
            fontSize={11}
            fill={AXIS_TEXT}
          >
            {l}
          </text>
        ) : null,
      )}
    </g>
  );
}

/** Keyboard: arrows move along the x axis, Escape clears. */
function useKeyIndex(
  n: number,
  setI: (f: (i: number | null) => number | null) => void,
) {
  return (e: KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const d = e.key === "ArrowRight" ? 1 : -1;
      setI((i) => Math.min(n - 1, Math.max(0, (i ?? (d > 0 ? -1 : n)) + d)));
    } else if (e.key === "Escape") setI(() => null);
  };
}

export interface Series {
  name: string;
  color: string;
  values: number[];
}

/** Lines over time with a crosshair; series are labelled at their right end. */
export function LineChart({
  labels,
  fullLabels,
  series,
  format,
  label,
}: {
  labels: string[];
  fullLabels: string[];
  series: Series[];
  format: (v: number) => string;
  label: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const onKey = useKeyIndex(labels.length, setHover);
  const endLabelW = 92;
  const max = niceMax(Math.max(...series.flatMap((s) => s.values)));
  const left = axisLeft(max, format);
  const innerW = Math.max(0, width - left - M.right - endLabelW);
  const innerH = H - M.top - M.bottom;
  const n = labels.length;
  const xAt = (i: number) =>
    left + (n <= 1 ? innerW / 2 : (innerW * i) / (n - 1));
  const yAt = (v: number) => M.top + innerH - (innerH * v) / max;

  // End labels: keep at least 14px apart.
  const ends = series
    .map((s, k) => ({ k, y: yAt(s.values[n - 1] ?? 0) }))
    .sort((a, b) => a.y - b.y);
  for (let j = 1; j < ends.length; j++)
    if (ends[j].y - ends[j - 1].y < 14) ends[j].y = ends[j - 1].y + 14;
  const endY = new Map(ends.map((e) => [e.k, e.y]));

  function pick(clientX: number, el: SVGSVGElement) {
    const x = clientX - el.getBoundingClientRect().left - left;
    const i = n <= 1 ? 0 : Math.round((x / innerW) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  }

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg
          width={width}
          height={H}
          role="img"
          aria-label={label}
          tabIndex={0}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
          onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
          onPointerLeave={() => setHover(null)}
          className="touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 rounded-lg"
        >
          <YAxis max={max} left={left} innerW={innerW} format={format} />
          <XLabels labels={labels} xAt={xAt} innerW={innerW} />
          {hover !== null && (
            <line
              x1={xAt(hover)}
              x2={xAt(hover)}
              y1={M.top}
              y2={M.top + innerH}
              stroke="#a1a1aa"
              strokeWidth={1}
            />
          )}
          {series.map((s, k) => (
            <g key={s.name}>
              <path
                d={s.values
                  .map((v, i) => `${i ? "L" : "M"}${xAt(i)},${yAt(v)}`)
                  .join("")}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {/* End marker + direct label (name in text ink, not series colour) */}
              <circle
                cx={xAt(n - 1)}
                cy={yAt(s.values[n - 1] ?? 0)}
                r={4}
                fill={s.color}
                stroke="#fff"
                strokeWidth={2}
              />
              <text
                x={xAt(n - 1) + 10}
                y={endY.get(k)}
                dy="0.32em"
                fontSize={12}
                fill="#3f3f46"
              >
                <tspan fontWeight={600}>{format(s.values[n - 1] ?? 0)}</tspan>{" "}
                {s.name}
              </text>
              {hover !== null && (
                <circle
                  cx={xAt(hover)}
                  cy={yAt(s.values[hover])}
                  r={4.5}
                  fill={s.color}
                  stroke="#fff"
                  strokeWidth={2}
                />
              )}
            </g>
          ))}
        </svg>
      )}
      {hover !== null && (
        <Tooltip
          x={xAt(hover)}
          width={width}
          title={fullLabels[hover]}
          rows={series.map((s) => ({
            label: s.name,
            value: format(s.values[hover]),
            color: s.color,
          }))}
        />
      )}
    </div>
  );
}

/** One series of bars; each bar's column is its hover target. */
export function BarChart({
  labels,
  fullLabels,
  values,
  name,
  color = SERIES[0],
  format,
  tooltipFormat = format,
  label,
}: {
  labels: string[];
  fullLabels: string[];
  values: number[];
  tooltipFormat?: (v: number) => string;
  name: string;
  color?: string;
  format: (v: number) => string;
  label: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const onKey = useKeyIndex(values.length, setHover);
  const max = niceMax(Math.max(...values));
  const left = axisLeft(max, format);
  const innerW = Math.max(0, width - left - M.right);
  const innerH = H - M.top - M.bottom;
  const n = values.length;
  const band = innerW / Math.max(n, 1);
  const barW = Math.max(2, Math.min(28, band - 2));
  const xAt = (i: number) => left + band * i + band / 2;
  const yAt = (v: number) => M.top + innerH - (innerH * v) / max;

  /** Bar with 4px rounded top, square base on the axis. */
  function bar(i: number, v: number) {
    const x = xAt(i) - barW / 2;
    const y = yAt(v);
    const h = M.top + innerH - y;
    if (h <= 0) return "";
    const r = Math.min(4, barW / 2, h);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + barW - r}Q${x + barW},${y} ${x + barW},${y + r}V${y + h}Z`;
  }

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg
          width={width}
          height={H}
          role="img"
          aria-label={label}
          tabIndex={0}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
          onPointerLeave={() => setHover(null)}
          className="touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 rounded-lg"
        >
          <YAxis max={max} left={left} innerW={innerW} format={format} />
          <XLabels labels={labels} xAt={xAt} innerW={innerW} />
          {values.map((v, i) => (
            <g key={i}>
              <path
                d={bar(i, v)}
                fill={color}
                opacity={hover === null || hover === i ? 1 : 0.45}
              />
              {/* Hit target: the whole column, bigger than the bar */}
              <rect
                x={left + band * i}
                y={M.top}
                width={band}
                height={innerH}
                fill="transparent"
                onPointerEnter={() => setHover(i)}
              />
            </g>
          ))}
        </svg>
      )}
      {hover !== null && (
        <Tooltip
          x={xAt(hover)}
          width={width}
          title={fullLabels[hover]}
          rows={[{ label: name, value: tooltipFormat(values[hover]) }]}
        />
      )}
    </div>
  );
}

/** Card holding one chart, with a Chart / Table switch. */
export function ChartCard({
  title,
  description,
  legend,
  chart,
  table,
}: {
  title: string;
  description?: string;
  legend?: { name: string; color: string }[];
  chart: ReactNode;
  table: { head: string[]; rows: (string | number)[][] };
}) {
  const [asTable, setAsTable] = useState(false);
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="rounded-2xl border border-line bg-white p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="font-semibold text-ink">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-sm text-ink-soft">{description}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setAsTable((t) => !t)}
          aria-pressed={asTable}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-ink-soft ring-1 ring-line ring-inset hover:text-ink hover:ring-ink/30"
        >
          {asTable ? (
            <LineIcon size={14} aria-hidden="true" />
          ) : (
            <Table2 size={14} aria-hidden="true" />
          )}
          {asTable ? "Chart" : "Table"}
        </button>
      </div>

      {legend && legend.length > 1 && !asTable && (
        <ul className="mt-3 flex flex-wrap gap-4 text-xs text-ink-soft">
          {legend.map((l) => (
            <li key={l.name} className="flex items-center gap-1.5">
              <span
                className="h-0.5 w-4 rounded-full"
                style={{ background: l.color }}
                aria-hidden="true"
              />
              {l.name}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        {asTable ? (
          <div className="max-h-[220px] overflow-auto rounded-lg ring-1 ring-line">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-zinc-50 text-left text-xs text-ink-soft">
                <tr>
                  {table.head.map((h, i) => (
                    <th
                      key={h}
                      className={`px-3 py-2 font-medium ${i ? "text-right" : ""}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {table.rows.map((r, j) => (
                  <tr key={j}>
                    {r.map((c, i) => (
                      <td
                        key={i}
                        className={`px-3 py-1.5 ${i ? "text-right tabular-nums" : "text-ink-soft"}`}
                      >
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          chart
        )}
      </div>
    </section>
  );
}
