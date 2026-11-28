/**
 * Small SVG chart building blocks for lesson widgets. Rules (from the dataviz guide): one y-axis,
 * bars start at zero unless a lesson deliberately shows the mistake, 2px lines, ≥8px markers with a
 * surface ring, hover/focus shows values, text uses ink tokens, colors from --chart-* tokens.
 */
import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import "./islands.css";

export const W = 560, H = 260;
export const PAD = { l: 52, r: 18, t: 18, b: 36 };

/** Round axis steps (1, 2, 5 × 10ⁿ) with at most 6 intervals. */
export function niceScale(min: number, maxValue: number): { max: number; step: number } {
  for (let p = 10 ** Math.floor(Math.log10(Math.max(1, maxValue - min)) - 1); ; p *= 10) {
    for (const m of [1, 2, 5]) {
      const step = m * p, max = Math.ceil(maxValue / step) * step;
      if ((max - min) / step <= 6) return { max, step };
    }
  }
}

export const yScale = (min: number, max: number) => (v: number) => PAD.t + (1 - (v - min) / (max - min || 1)) * (H - PAD.t - PAD.b);

export function YAxis({ min, max, fmt }: { min: number; max: number; fmt: (v: number) => string }) {
  const { step } = niceScale(min, max);
  const y = yScale(min, max);
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);
  return (
    <g>
      {ticks.map((t) => (
        <g>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} class="cp-grid" />
          <text x={PAD.l - 8} y={y(t) + 4} text-anchor="end" class="cp-tick">{fmt(t)}</text>
        </g>
      ))}
      <line x1={PAD.l} x2={W - PAD.r} y1={H - PAD.b} y2={H - PAD.b} class="cp-base" />
    </g>
  );
}

/** A rounded-top bar path (4px data end, square at the baseline). */
export function barPath(x: number, w: number, top: number, base: number) {
  const h = Math.max(0, base - top), r = Math.min(4, h, w / 2);
  return `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${base} Z`;
}

export interface Bar { label: string; value: number; color?: "c1" | "c2" | "muted" }
/** Vertical bars with a hover/focus readout. `zero=false` deliberately truncates the axis (for the honesty lesson). */
export function BarChart({ bars, fmt, zero = true, min: forcedMin, label, annotate }: { bars: Bar[]; fmt: (v: number) => string; zero?: boolean; min?: number; label: string; annotate?: { index: number; text: string } }) {
  const [hover, setHover] = useState<Bar | null>(null);
  const maxV = Math.max(...bars.map((b) => b.value));
  const min = zero ? 0 : forcedMin ?? 0;
  const { max } = niceScale(min, maxV);
  const y = yScale(min, max);
  const band = (W - PAD.l - PAD.r) / bars.length;
  const bw = Math.min(28, band * 0.6);
  const base = H - PAD.b;
  return (
    <div class="ck">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <YAxis min={min} max={max} fmt={fmt} />
        {bars.map((b, i) => {
          const x = PAD.l + band * i + band / 2 - bw / 2;
          const top = Math.min(base, y(b.value));
          return (
            <g class="cp-hit" tabIndex={0} aria-label={`${b.label}: ${fmt(b.value)}`} onPointerEnter={() => setHover(b)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(b)} onBlur={() => setHover(null)}>
              <rect x={PAD.l + band * i} y={PAD.t} width={band} height={base - PAD.t} fill="transparent" />
              <path d={barPath(x, bw, top, base)} class={`ck-bar ck-${b.color ?? "c1"}`} />
              <text x={x + bw / 2} y={base + 20} text-anchor="middle" class="cp-tick">{b.label}</text>
              {annotate?.index === i && <text x={x + bw / 2} y={top - 8} text-anchor="middle" class="cp-label">{annotate.text}</text>}
            </g>
          );
        })}
      </svg>
      <p class="cp-tip" aria-live="polite">{hover ? <><b>{hover.label}</b>: {fmt(hover.value)}</> : "Hover over or tab to a bar to see its value."}</p>
    </div>
  );
}

export interface Series { name: string; values: number[]; color: "c1" | "c2" }
/** Lines over shared x labels, with a crosshair readout, a legend that toggles series, and end labels. */
export function LineChart({ x, series, fmt, label }: { x: string[]; series: Series[]; fmt: (v: number) => string; label: string }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const [hi, setHi] = useState<number | null>(null);
  const shown = series.filter((s) => !hidden.includes(s.name));
  const maxV = Math.max(1, ...shown.flatMap((s) => s.values));
  const { max } = niceScale(0, maxV);
  const y = yScale(0, max);
  // Leave room on the right for end labels (series names), so nothing spills off a phone screen.
  // (A single series needs no end label: the chart's heading already names it.)
  const endLabels = series.length > 1 && series.length <= 4;
  const step = (W - PAD.l - PAD.r - 12 - (endLabels ? 60 : 0)) / Math.max(1, x.length - 1);
  const px = (i: number) => PAD.l + 12 + i * step;
  return (
    <div class="ck">
      {series.length > 1 && (
        <div class="ck-legend" role="group" aria-label="Show or hide a series">
          {series.map((s) => (
            <button type="button" class="ck-key" aria-pressed={!hidden.includes(s.name)} onClick={() => setHidden(hidden.includes(s.name) ? hidden.filter((h) => h !== s.name) : [...hidden, s.name])}>
              <i class={`ck-sw ck-${s.color}`} />{s.name}
            </button>
          ))}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} onPointerLeave={() => setHi(null)}>
        <YAxis min={0} max={max} fmt={fmt} />
        {hi !== null && <line x1={px(hi)} x2={px(hi)} y1={PAD.t} y2={H - PAD.b} class="ck-cross" />}
        {shown.map((s) => (
          <g>
            <polyline points={s.values.map((v, i) => `${px(i)},${y(v)}`).join(" ")} class={`ck-line ck-stroke-${s.color}`} />
            {s.values.map((v, i) => <circle cx={px(i)} cy={y(v)} r={hi === i ? 6 : 4} class={`ck-dot ck-${s.color}`} />)}
            {endLabels && <text x={px(s.values.length - 1) + 8} y={y(s.values[s.values.length - 1]) + 4} class="cp-label ck-endlabel">{s.name}</text>}
          </g>
        ))}
        {x.map((lab, i) => (
          <g class="cp-hit" tabIndex={0} aria-label={`${lab}: ${shown.map((s) => `${s.name} ${fmt(s.values[i])}`).join(", ")}`} onPointerEnter={() => setHi(i)} onFocus={() => setHi(i)} onBlur={() => setHi(null)}>
            <rect x={px(i) - step / 2} y={PAD.t} width={step} height={H - PAD.t - PAD.b} fill="transparent" />
            <text x={px(i)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{lab}</text>
          </g>
        ))}
      </svg>
      <p class="cp-tip" aria-live="polite">{hi !== null ? <><b>{x[hi]}</b>: {shown.map((s) => `${s.name} ${fmt(s.values[hi])}`).join(" · ")}</> : "Hover over or tab through the points to see the values."}</p>
    </div>
  );
}

/** A "Show as table" toggle under a chart. */
export function TableToggle({ head, rows }: { head: string[]; rows: (string | number)[][] }): ComponentChildren {
  const [open, setOpen] = useState(false);
  return (
    <div class="pg">
      <button type="button" class="btn ghost small" style="align-self:flex-start" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide table" : "Show as table"}</button>
      {open && <div class="isl-result"><table><thead><tr>{head.map((h, i) => <th class={i ? "n" : ""}>{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr>{r.map((c, i) => <td class={i ? "n" : ""}>{c}</td>)}</tr>)}</tbody></table></div>}
    </div>
  );
}
