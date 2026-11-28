import { useState } from "preact/hooks";
import { days, londonCups } from "../../data/basics";
import { orders } from "../../data/datasets";
import "./islands.css";

type Kind = "bar" | "line" | "pie";
interface Datum { label: string; value: number }
interface Scenario { id: string; question: string; unit: string; data: Datum[]; verdict: Record<Kind, { grade: "best" | "ok" | "bad"; why: string }> }

const sumBy = (key: "city" | "product") => {
  const m = new Map<string, number>();
  orders.forEach((o) => m.set(o[key], (m.get(o[key]) ?? 0) + o.amount));
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
};

export const SCENARIOS: Scenario[] = [
  {
    id: "compare", question: "Which city sold the most?", unit: "$", data: sumBy("city"),
    verdict: {
      bar: { grade: "best", why: "Bars make it easy to compare amounts side by side. Sorted biggest first, the answer jumps out." },
      line: { grade: "bad", why: "A line suggests the cities follow each other in time. They don't; they're separate groups." },
      pie: { grade: "ok", why: "A pie shows each city's share of the total, but comparing slice sizes by eye is harder than comparing bar lengths." },
    },
  },
  {
    id: "time", question: "How did London's sales change through the week?", unit: " cups", data: days.map((d, i) => ({ label: d, value: londonCups[i] })),
    verdict: {
      line: { grade: "best", why: "A line shows change over time: you see the weekend jump straight away." },
      bar: { grade: "ok", why: "Columns work for a few time steps, but the trend is easier to follow with a line." },
      pie: { grade: "bad", why: "A pie has no order, so the story of the week disappears. Seven similar slices are also hard to compare." },
    },
  },
  {
    id: "share", question: "What share of sales is coffee?", unit: "$", data: sumBy("product"),
    verdict: {
      pie: { grade: "best", why: "With just two or three parts of one whole, a pie shows the share clearly." },
      bar: { grade: "ok", why: "Bars compare the two amounts well, but don't show 'part of a whole' as directly." },
      line: { grade: "bad", why: "Coffee and Tea aren't steps in time, so a line between them means nothing." },
    },
  },
];

const W = 560, H = 240, PAD = { l: 48, r: 16, t: 16, b: 34 };
/** Round axis steps (1, 2, 5 × 10ⁿ) with at most 6 intervals. Returns the axis top and its step. */
export function niceScale(min: number, maxValue: number): { max: number; step: number } {
  for (let p = 10 ** Math.floor(Math.log10(Math.max(1, maxValue - min)) - 1); ; p *= 10) {
    for (const m of [1, 2, 5]) {
      const step = m * p, max = Math.ceil(maxValue / step) * step;
      if ((max - min) / step <= 6) return { max, step };
    }
  }
}
const niceMax = (v: number, min = 0) => niceScale(min, v).max;

function Axis({ min, max, unit }: { min: number; max: number; unit: string }) {
  const { step } = niceScale(min, max);
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);
  const y = (v: number) => PAD.t + (1 - (v - min) / (max - min)) * (H - PAD.t - PAD.b);
  return (
    <g>
      {ticks.map((t) => (
        <g>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} class="cp-grid" />
          <text x={PAD.l - 8} y={y(t) + 4} text-anchor="end" class="cp-tick">{unit === "$" ? `$${Math.round(t)}` : Math.round(t)}</text>
        </g>
      ))}
    </g>
  );
}

function Bars({ data, unit, zero, onHover }: { data: Datum[]; unit: string; zero: boolean; onHover: (d: Datum | null) => void }) {
  // Misleading mode: start just below the second-biggest value, as a careless chart would.
  const second = [...data.map((d) => d.value)].sort((a, b) => b - a)[1] ?? 0;
  const min = zero ? 0 : Math.max(0, Math.floor((second - 10) / 10) * 10);
  const max = niceMax(Math.max(...data.map((d) => d.value)), min);
  const band = (W - PAD.l - PAD.r) / data.length;
  const bw = Math.min(24, band * 0.6);
  const y = (v: number) => PAD.t + (1 - (v - min) / (max - min)) * (H - PAD.t - PAD.b);
  const base = H - PAD.b;
  return (
    <g>
      <Axis min={min} max={max} unit={unit} />
      {data.map((d, i) => {
        const x = PAD.l + band * i + band / 2 - bw / 2;
        const top = Math.min(base, y(d.value)), h = Math.max(0, base - top), r = Math.min(4, h);
        const path = `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${base} Z`;
        return (
          <g class="cp-hit" tabIndex={0} aria-label={`${d.label}: ${unit === "$" ? "$" + d.value : d.value + unit}`}
            onPointerEnter={() => onHover(d)} onPointerLeave={() => onHover(null)} onFocus={() => onHover(d)} onBlur={() => onHover(null)}>
            <rect x={PAD.l + band * i} y={PAD.t} width={band} height={base - PAD.t} fill="transparent" />
            <path d={path} class="cp-bar" />
            <text x={x + bw / 2} y={base + 20} text-anchor="middle" class="cp-tick">{d.label}</text>
          </g>
        );
      })}
      <line x1={PAD.l} x2={W - PAD.r} y1={base} y2={base} class="cp-base" />
    </g>
  );
}

function Line({ data, unit, onHover }: { data: Datum[]; unit: string; onHover: (d: Datum | null) => void }) {
  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const step = (W - PAD.l - PAD.r) / (data.length - 1 || 1);
  const x = (i: number) => PAD.l + 12 + i * (step - 24 / (data.length - 1 || 1));
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
  const last = data[data.length - 1];
  return (
    <g>
      <Axis min={0} max={max} unit={unit} />
      <polyline points={data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ")} class="cp-line" />
      {data.map((d, i) => (
        <g class="cp-hit" tabIndex={0} aria-label={`${d.label}: ${unit === "$" ? "$" + d.value : d.value + unit}`}
          onPointerEnter={() => onHover(d)} onPointerLeave={() => onHover(null)} onFocus={() => onHover(d)} onBlur={() => onHover(null)}>
          <circle cx={x(i)} cy={y(d.value)} r={14} fill="transparent" />
          <circle cx={x(i)} cy={y(d.value)} r={4.5} class="cp-dot" />
          <text x={x(i)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{d.label}</text>
        </g>
      ))}
      <text x={x(data.length - 1)} y={y(last.value) - 12} text-anchor="end" class="cp-label">{last.value}</text>
      <line x1={PAD.l} x2={W - PAD.r} y1={H - PAD.b} y2={H - PAD.b} class="cp-base" />
    </g>
  );
}

function Pie({ data, unit, onHover }: { data: Datum[]; unit: string; onHover: (d: Datum | null) => void }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const cx = 150, cy = H / 2, r = 92;
  let angle = -Math.PI / 2;
  const slices = data.map((d, i) => {
    const a0 = angle, a1 = angle + (d.value / total) * Math.PI * 2;
    angle = a1;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const p = (a: number) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    return { d, i, path: `M${cx},${cy} L${p(a0)} A${r},${r} 0 ${large} 1 ${p(a1)} Z` };
  });
  return (
    <g>
      {slices.map((s) => (
        <path d={s.path} class={`cp-slice cp-s${Math.min(s.i, 2) + 1}`} tabIndex={0} aria-label={`${s.d.label}: ${Math.round((s.d.value / total) * 1000) / 10}%`}
          onPointerEnter={() => onHover(s.d)} onPointerLeave={() => onHover(null)} onFocus={() => onHover(s.d)} onBlur={() => onHover(null)} />
      ))}
      <g transform={`translate(${cx + r + 40}, ${cy - data.length * 14})`}>
        {data.map((d, i) => (
          <g transform={`translate(0, ${i * 30})`}>
            <rect width={14} height={14} rx={3} y={-11} class={`cp-s${Math.min(i, 2) + 1}`} />
            <text x={22} class="cp-legend">{d.label} · {Math.round((d.value / total) * 1000) / 10}% ({unit === "$" ? "$" + d.value : d.value + unit})</text>
          </g>
        ))}
      </g>
    </g>
  );
}

/** Pick a chart type for a question and see whether it fits, why, and what the chart looks like. */
export default function ChartPicker({ scenarios = ["compare", "time", "share"], axisToggle = false }: { scenarios?: string[]; axisToggle?: boolean }) {
  const list = SCENARIOS.filter((s) => scenarios.includes(s.id));
  const [sid, setSid] = useState(list[0].id);
  const [kind, setKind] = useState<Kind>("bar");
  const [zero, setZero] = useState(true);
  const [hover, setHover] = useState<Datum | null>(null);
  const [table, setTable] = useState(false);
  const s = list.find((x) => x.id === sid)!;
  const v = s.verdict[kind];
  const fmt = (d: Datum) => (s.unit === "$" ? `$${d.value}` : `${d.value}${s.unit}`);

  return (
    <div class="pg">
      {list.length > 1 && (
        <div class="isl-tabs" role="tablist" aria-label="Question">
          {list.map((x) => <button type="button" role="tab" class="isl-tab" aria-selected={x.id === sid} onClick={() => { setSid(x.id); setHover(null); }}>{x.question}</button>)}
        </div>
      )}
      <p><b>Question:</b> {s.question}</p>
      <div class="chips" role="group" aria-label="Chart type">
        {(["bar", "line", "pie"] as Kind[]).map((k) => <button type="button" class="chip" aria-pressed={k === kind} onClick={() => { setKind(k); setHover(null); }}>{k === "bar" ? "Bar chart" : k === "line" ? "Line chart" : "Pie chart"}</button>)}
      </div>
      <div class="cp-box">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${kind} chart: ${s.question}`}>
          {kind === "bar" && <Bars data={s.data} unit={s.unit} zero={zero} onHover={setHover} />}
          {kind === "line" && <Line data={s.data} unit={s.unit} onHover={setHover} />}
          {kind === "pie" && <Pie data={s.data} unit={s.unit} onHover={setHover} />}
        </svg>
        <p class="cp-tip" aria-live="polite">{hover ? <><b>{hover.label}</b>: {fmt(hover)}</> : "Hover over or tab to a mark to see its value."}</p>
      </div>
      <p class={`cp-verdict cp-${v.grade}`} aria-live="polite"><b>{v.grade === "best" ? "✓ Best fit." : v.grade === "ok" ? "~ Works, but not the best." : "✗ Misleading here."}</b> {v.why}</p>
      <div class="row">
        {axisToggle && kind === "bar" && (
          <label class="cp-toggle"><input type="checkbox" checked={zero} onChange={(e) => setZero((e.target as HTMLInputElement).checked)} /> Start the axis at 0</label>
        )}
        <button type="button" class="btn ghost small" aria-expanded={table} onClick={() => setTable(!table)}>{table ? "Hide table" : "Show as table"}</button>
      </div>
      {axisToggle && kind === "bar" && !zero && <p class="cp-verdict cp-bad"><b>✗ Misleading axis.</b> The axis no longer starts at 0, so small differences look huge.{sid === "compare" ? " Here it starts at $270: London's bar looks twice as tall as New York's although London sold only $10 more, and Tokyo's bar disappears." : ""}</p>}
      {table && (
        <div class="isl-result"><table><thead><tr><th>{s.id === "time" ? "day" : s.id === "share" ? "product" : "city"}</th><th class="n">value</th></tr></thead>
          <tbody>{s.data.map((d) => <tr><td>{d.label}</td><td class="n">{fmt(d)}</td></tr>)}</tbody></table></div>
      )}
    </div>
  );
}
