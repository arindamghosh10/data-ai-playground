import { useRef, useState } from "preact/hooks";
import { mean, median, range, round, stdev } from "../../lib/stats";
import "./islands.css";

type Stat = "mean" | "median" | "range" | "sd";
interface Props {
  values: number[];
  labels: string[];
  min: number;
  max: number;
  unit?: string;
  show?: Stat[];
  /** An optional extra value the learner can switch on, e.g. a very large salary. */
  extra?: { label: string; value: number; button: string };
  title?: string;
}

/** A number line with draggable dots. Shows the mean, median, range and spread as you move them. */
export default function DotPlot({ values, labels, min, max, unit = "", show = ["mean", "median"], extra, title = "Drag the dots" }: Props) {
  const [vals, setVals] = useState(values);
  const [withExtra, setWithExtra] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  const X0 = 30, X1 = 570, Y = 92;
  const all = withExtra && extra ? [...vals, extra.value] : vals;
  const allLabels = withExtra && extra ? [...labels, extra.label] : labels;
  const lo = Math.min(min, ...all), hi = Math.max(max, ...all);
  const sx = (v: number) => X0 + ((v - lo) / (hi - lo || 1)) * (X1 - X0);
  const m = mean(all), md = median(all);
  const ticks = Array.from({ length: 6 }, (_, i) => round(lo + ((hi - lo) * i) / 5, 0));

  const toVal = (clientX: number) => {
    const p = svg.current!.createSVGPoint(); p.x = clientX; p.y = 0;
    const q = p.matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return Math.round(Math.max(min, Math.min(max, lo + ((q.x - X0) / (X1 - X0)) * (hi - lo))));
  };
  const set = (i: number, v: number) => setVals((old) => old.map((x, k) => (k === i ? Math.max(min, Math.min(max, v)) : x)));
  const fmt = (x: number) => `${round(x, 1)}${unit}`;

  return (
    <div class="pg dp">
      <p class="isl-status"><b>{title}.</b> Use a mouse, a finger, or Tab then the arrow keys.</p>
      <div class="dp-box">
        <svg ref={svg} viewBox="0 0 600 150" role="group" aria-label="Number line with draggable values" style="touch-action:none"
          onPointerMove={(e) => { if (drag.current !== null) set(drag.current, toVal(e.clientX)); }}
          onPointerUp={() => (drag.current = null)} onPointerLeave={() => (drag.current = null)}>
          <line x1={X0} x2={X1} y1={Y} y2={Y} class="dp-axis" />
          {ticks.map((t) => <text x={sx(t)} y={Y + 32} text-anchor="middle" class="dp-tick">{t}</text>)}
          {show.includes("range") && <rect x={sx(Math.min(...all))} width={Math.max(2, sx(Math.max(...all)) - sx(Math.min(...all)))} y={Y + 8} height={6} rx={3} class="dp-range" />}
          {show.includes("median") && <g><line x1={sx(md)} x2={sx(md)} y1={30} y2={Y} class="dp-median" /><text x={Math.min(Math.max(sx(md), 60), 540)} y={22} text-anchor="middle" class="dp-mlabel dp-mtext">median {fmt(md)}</text></g>}
          {show.includes("mean") && <g><line x1={sx(m)} x2={sx(m)} y1={44} y2={Y} class="dp-mean" /><text x={Math.min(Math.max(sx(m), 60), 540)} y={show.includes("median") ? 40 : 22} text-anchor="middle" class="dp-mlabel dp-atext">mean {fmt(m)}</text></g>}
          {all.map((v, i) => {
            const isExtra = withExtra && extra && i === all.length - 1;
            return (
              <circle cx={sx(v)} cy={Y} r={12} class={`dp-dot${isExtra ? " dp-extra" : ""}`} tabIndex={isExtra ? -1 : 0} role="slider"
                aria-label={allLabels[i]} aria-valuenow={v} aria-valuemin={min} aria-valuemax={max} aria-valuetext={`${allLabels[i]}: ${v}${unit}`}
                onPointerDown={(e) => { if (isExtra) return; drag.current = i; (e.target as Element).setPointerCapture?.(e.pointerId); }}
                onKeyDown={(e) => {
                  if (isExtra) return;
                  const step = e.shiftKey ? 10 : 1;
                  if (e.key === "ArrowRight" || e.key === "ArrowUp") { set(i, v + step); e.preventDefault(); }
                  if (e.key === "ArrowLeft" || e.key === "ArrowDown") { set(i, v - step); e.preventDefault(); }
                }} />
            );
          })}
        </svg>
      </div>
      <div class="dp-chips">{all.map((v, i) => <span class="dp-chip">{allLabels[i]} <b>{v}{unit}</b></span>)}</div>
      <div class="dp-stats" aria-live="polite">
        {show.includes("mean") && <span><i class="sw sw-mean" />Mean <b>{fmt(m)}</b></span>}
        {show.includes("median") && <span><i class="sw sw-median" />Median <b>{fmt(md)}</b></span>}
        {show.includes("range") && <span>Range <b>{fmt(range(all))}</b></span>}
        {show.includes("sd") && <span>Standard deviation <b>{fmt(stdev(all))}</b></span>}
      </div>
      <div class="row">
        {extra && <button type="button" class="btn sun small" aria-pressed={withExtra} onClick={() => setWithExtra(!withExtra)}>{withExtra ? `Remove ${extra.label}` : extra.button}</button>}
        <button type="button" class="btn ghost small" onClick={() => { setVals(values); setWithExtra(false); }}>Reset</button>
      </div>
    </div>
  );
}
