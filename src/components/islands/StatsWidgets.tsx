/** Interactive widgets for the Statistics track. All randomness is seeded, so every visit starts the same way. */
import { useRef, useState } from "preact/hooks";
import { Histogram, ScatterChart, ticksFor, W, H, PAD } from "./chartkit";
import { abTest, histogram, normPdf, sampleSize, sd } from "../../lib/statdata";
import { DIST, distLab, drawIntervals, drawMeans, extreme, normalAt, OBSERVED, pairData, PAIRS, PERM_BINS, rng, SAMPLING_BINS, shuffleDiffs, WAIT_MEAN, WAIT_SD, type DistColumn, type Interval } from "../../lib/statlab";
import "./islands.css";

const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
const money = (v: number) => `$${v.toFixed(2)}`;
const mins = (v: number) => `${v.toFixed(2)} min`;
const Tile = ({ k, v, s }: { k: string; v: string; s?: string }) => <div class="db-tile"><span class="db-k">{k}</span><b class="db-v">{v}</b>{s && <span class="db-s">{s}</span>}</div>;

/** Distributions: see the shape, and watch one outlier pull the mean but not the median. */
export function DistributionLab() {
  const [col, setCol] = useState<DistColumn>("amount");
  const [outlier, setOutlier] = useState(false);
  const d = DIST[col], base = distLab(col, false), now = distLab(col, outlier);
  const f = col === "amount" ? money : mins;
  const last = d.hi;
  return (
    <div class="pg">
      <div class="row">
        <div class="isl-tabs" role="group" aria-label="Column">
          <button type="button" class="isl-tab" aria-selected={col === "amount"} onClick={() => setCol("amount")}>Order amount</button>
          <button type="button" class="isl-tab" aria-selected={col === "wait"} onClick={() => setCol("wait")}>Wait time</button>
        </div>
        <label class="cp-toggle"><input type="checkbox" checked={outlier} onChange={(e) => setOutlier((e.target as HTMLInputElement).checked)} /> Add one {col === "amount" ? "$500 order" : "30-minute wait"}</label>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Mean" v={f(now.mean)} s={outlier ? `moved ${f(now.mean - base.mean)}` : `${now.n} orders`} />
        <Tile k="Median" v={f(now.median)} s={outlier ? `moved ${f(now.median - base.median)}` : "the middle value"} />
        <Tile k="Std" v={f(now.sd)} s="typical distance from the mean" />
      </div>
      <Histogram bins={now.bins} fmtX={(v) => (v === last ? `${v}+` : String(v))} unit="orders" label={`${d.name} histogram`}
        markers={[{ x: Math.min(now.median, last), label: `median ${f(now.median)}`, tone: "c2" }, { x: Math.min(now.mean, last), label: `mean ${f(now.mean)}` }]} />
      <p class="isl-status">{col === "amount"
        ? "Right-skewed: most orders are small, a few big office orders stretch the tail and pull the mean above the median."
        : "Roughly symmetric and bell-shaped: mean and median almost match."}{outlier && " One extreme value moves the mean much more than the median."}</p>
    </div>
  );
}

/** The normal curve: pick a wait time; compare the curve's prediction with the real 600 orders. */
export function NormalExplorer() {
  const [x, setX] = useState(6);
  const r = normalAt(x);
  const lo = 0, hi = 8.5, peak = normPdf(0) / WAIT_SD;
  const px = (v: number) => PAD.l + ((v - lo) / (hi - lo)) * (W - PAD.l - PAD.r);
  const py = (d: number) => H - PAD.b - (d / (peak * 1.1)) * (H - PAD.t - PAD.b);
  const xs = Array.from({ length: 171 }, (_, i) => lo + (i * (hi - lo)) / 170);
  const dens = (v: number) => normPdf((v - WAIT_MEAN) / WAIT_SD) / WAIT_SD;
  const curve = xs.map((v) => `${px(v)},${py(dens(v))}`).join(" ");
  const left = xs.filter((v) => v <= x);
  const area = `M${px(lo)},${py(0)} ` + left.map((v) => `L${px(v)},${py(dens(v))}`).join(" ") + ` L${px(x)},${py(dens(x))} L${px(x)},${py(0)} Z`;
  return (
    <div class="pg">
      <label class="st-slider"><span>A wait of <b>{x.toFixed(1)} minutes</b></span>
        <input type="range" min="1" max="8" step="0.1" value={x} onInput={(e) => setX(Number((e.target as HTMLInputElement).value))} />
      </label>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Normal curve of wait times, mean ${WAIT_MEAN.toFixed(2)}, std ${WAIT_SD.toFixed(2)}, shaded below ${x.toFixed(1)} minutes`}>
          <path d={area} class="st-area" />
          <polyline points={curve} class="ck-line ck-stroke-c1" />
          <line x1={PAD.l} x2={W - PAD.r} y1={py(0)} y2={py(0)} class="cp-base" />
          {[-2, -1, 0, 1, 2].map((k) => <line x1={px(WAIT_MEAN + k * WAIT_SD)} x2={px(WAIT_MEAN + k * WAIT_SD)} y1={py(0)} y2={py(0) + 6} class="cp-base" />)}
          {ticksFor(0, 8, 8).map((t) => <text x={px(t)} y={H - PAD.b + 22} text-anchor="middle" class="cp-tick">{t}</text>)}
          <line x1={px(x)} x2={px(x)} y1={PAD.t} y2={py(0)} class="ck-mline ck-m-c2" />
          <text x={px(x) + (x > 6.5 ? -6 : 6)} y={PAD.t + 12} text-anchor={x > 6.5 ? "end" : "start"} class="cp-label">z = {r.z.toFixed(2)}</text>
        </svg>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="z-score" v={r.z.toFixed(2)} s="std away from the mean" />
        <Tile k="Curve says" v={pct(r.model)} s="of waits are shorter" />
        <Tile k="Real data" v={pct(r.data)} s="of the 600 orders" />
      </div>
      <p class="isl-status">Mean {WAIT_MEAN.toFixed(2)} min, std {WAIT_SD.toFixed(2)} min. The tick marks under the curve are 1 and 2 std from the mean. When the two percentages agree, the normal curve is a good model for this data.</p>
    </div>
  );
}

/** Sampling: draw samples, watch the sample means pile up around the true mean. */
export function SamplingLab() {
  const r = useRef(rng(42));
  const [n, setN] = useState(30);
  const [means, setMeans] = useState<number[]>([]);
  const draw = (k: number) => setMeans([...means, ...drawMeans(r.current, n, k)]);
  const setSize = (v: number) => { setN(v); setMeans([]); };
  const bins = histogram(means.map((m) => Math.max(SAMPLING_BINS.lo, Math.min(SAMPLING_BINS.hi, m))), SAMPLING_BINS.lo, SAMPLING_BINS.hi, SAMPLING_BINS.bins);
  const last = means[means.length - 1];
  return (
    <div class="pg">
      <div class="row">
        <div class="isl-tabs" role="group" aria-label="Sample size">
          {[5, 30, 100].map((v) => <button type="button" class="isl-tab" aria-selected={n === v} onClick={() => setSize(v)}>n = {v}</button>)}
        </div>
      </div>
      <div class="row">
        <button type="button" class="btn small" onClick={() => draw(1)}>Draw 1 sample</button>
        <button type="button" class="btn ghost small" onClick={() => draw(100)}>Draw 100 samples</button>
        <button type="button" class="btn ghost small" onClick={() => setMeans([])} disabled={!means.length}>Reset</button>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Last sample mean" v={last === undefined ? "–" : mins(last)} s={`true mean ${mins(WAIT_MEAN)}`} />
        <Tile k="Samples drawn" v={String(means.length)} s={`of ${n} orders each`} />
        <Tile k="Spread of means" v={means.length > 1 ? sd(means).toFixed(3) : "–"} s={`theory: std/√n = ${(WAIT_SD / Math.sqrt(n)).toFixed(3)}`} />
      </div>
      <Histogram bins={bins} fmtX={(v) => v.toFixed(1)} unit="sample means" label={`Histogram of ${means.length} sample means`} markers={[{ x: WAIT_MEAN, label: "true mean", tone: "c2" }]} empty="Draw a sample to start" />
      <p class="isl-status">Try n = 5, then n = 100: with bigger samples the means bunch up much more tightly around the true mean.</p>
    </div>
  );
}

/** Confidence intervals: 20 samples, 20 intervals; how many catch the true mean? */
export function CILab() {
  const r = useRef(rng(7));
  const [level, setLevel] = useState(0.95);
  const [state, setState] = useState(() => {
    const ivs = drawIntervals(r.current, 40, 0.95, 20);
    return { ivs, hit: ivs.filter((i) => i.hit).length, all: 20 };
  });
  const draw = (lv: number, reset: boolean) => {
    const next = drawIntervals(r.current, 40, lv, 20), h = next.filter((i) => i.hit).length;
    setState(reset ? { ivs: next, hit: h, all: 20 } : { ivs: next, hit: state.hit + h, all: state.all + 20 });
  };
  const { ivs, hit: totalHit, all: totalAll } = state;
  const lo = 3.2, hi = 5.2;
  const px = (v: number) => PAD.l + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (W - PAD.l - PAD.r);
  const rowH = (H - PAD.t - PAD.b) / 20;
  const hits = ivs.filter((i) => i.hit).length;
  return (
    <div class="pg">
      <div class="row">
        <div class="isl-tabs" role="group" aria-label="Confidence level">
          {[0.9, 0.95, 0.99].map((v) => <button type="button" class="isl-tab" aria-selected={level === v} onClick={() => { setLevel(v); draw(v, true); }}>{v * 100}%</button>)}
        </div>
        <button type="button" class="btn small" onClick={() => draw(level, false)}>Draw 20 new samples</button>
      </div>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${hits} of 20 intervals contain the true mean`}>
          {ticksFor(lo, hi, 5).map((t) => <g><line x1={px(t)} x2={px(t)} y1={PAD.t} y2={H - PAD.b} class="cp-grid" /><text x={px(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{t.toFixed(1)}</text></g>)}
          <line x1={px(WAIT_MEAN)} x2={px(WAIT_MEAN)} y1={PAD.t - 6} y2={H - PAD.b} class="ck-mline ck-m-ink" />
          <text x={px(WAIT_MEAN) + 6} y={PAD.t + 2} class="cp-label">true mean</text>
          {ivs.map((iv, i) => {
            const y = PAD.t + 10 + i * rowH;
            return (
              <g aria-label={`${iv.low.toFixed(2)} to ${iv.high.toFixed(2)}${iv.hit ? "" : ", missed"}`}>
                <line x1={px(iv.low)} x2={px(iv.high)} y1={y} y2={y} class={`st-iv ${iv.hit ? "st-hit" : "st-miss"}`} />
                <circle cx={px(iv.mean)} cy={y} r="3.5" class={iv.hit ? "ck-c1" : "ck-c2"} />
                {!iv.hit && <text x={Math.min(px(iv.high), W - PAD.r - 40) + 8} y={y + 4} class="cp-label st-misslabel">missed</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <p class="cp-verdict cp-ok" aria-live="polite"><b>{hits} of 20</b> intervals contain the true mean ({mins(WAIT_MEAN)}).{totalAll > 20 && <> So far: {totalHit} of {totalAll} ({pct(totalHit / totalAll, 0)}).</>} Expected in the long run: about {level * 100}%.</p>
    </div>
  );
}

/** Correlation vs causation: three pairs, their r, and whether one causes the other. */
export function CorrelationLab() {
  const [id, setId] = useState(PAIRS[0].id);
  const p = pairData(id);
  return (
    <div class="pg">
      <div class="te-filters">
        <label>Compare <select value={id} onChange={(e) => setId((e.target as HTMLSelectElement).value)}>
          {PAIRS.map((q) => <option value={q.id}>{q.xTitle.replace(" (°C)", "")} vs {q.yTitle}</option>)}
        </select></label>
      </div>
      <p class="ms-title"><b>r = {p.r.toFixed(2)}</b> · {Math.abs(p.r) > 0.7 ? "strong" : Math.abs(p.r) > 0.4 ? "moderate" : "weak"} {p.r > 0 ? "positive" : "negative"} correlation</p>
      <ScatterChart points={p.points} xTitle={p.xTitle} yTitle={p.yTitle} label={`Scatter plot of ${p.yTitle} against ${p.xTitle}, r = ${p.r.toFixed(2)}`} />
      <p class={`cp-verdict ${p.causal === "yes" ? "cp-best" : "cp-bad"}`} aria-live="polite"><b>{p.causal === "yes" ? "Likely causal." : "Not causal."}</b> {p.verdict}</p>
    </div>
  );
}

/** Hypothesis test by shuffling: if the city didn't matter, how often would we see a gap this big? */
export function PermutationLab() {
  const r = useRef(rng(3));
  const [diffs, setDiffs] = useState<number[]>([]);
  const add = (k: number) => setDiffs([...diffs, ...shuffleDiffs(r.current, k)]);
  const bins = histogram(diffs.map((d) => Math.max(PERM_BINS.lo, Math.min(PERM_BINS.hi, d))), PERM_BINS.lo, PERM_BINS.hi, PERM_BINS.bins);
  const ext = diffs.filter(extreme).length;
  const last = diffs[diffs.length - 1];
  return (
    <div class="pg">
      <p class="ms-title"><b>Observed: London waits {OBSERVED.toFixed(3)} min longer</b> (first 20 orders in each city)</p>
      <div class="row">
        <button type="button" class="btn small" onClick={() => add(1)}>Shuffle once</button>
        <button type="button" class="btn ghost small" onClick={() => add(1000)}>Shuffle 1,000 times</button>
        <button type="button" class="btn ghost small" onClick={() => setDiffs([])} disabled={!diffs.length}>Reset</button>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Last shuffle" v={last === undefined ? "–" : `${last >= 0 ? "+" : ""}${last.toFixed(2)}`} s="difference, labels mixed" />
        <Tile k="Shuffles" v={diffs.length.toLocaleString("en-US")} />
        <Tile k="p-value" v={diffs.length ? (ext / diffs.length).toFixed(3) : "–"} s={diffs.length ? `${ext} as extreme` : "shuffle to estimate"} />
      </div>
      <Histogram bins={bins} fmtX={(v) => v.toFixed(1)} unit="shuffles" label={`Differences from ${diffs.length} shuffles`} hot={(b) => b.lo >= Math.abs(OBSERVED) - 1e-9 || b.hi <= -Math.abs(OBSERVED) + 1e-9}
        markers={[{ x: -OBSERVED, label: "", tone: "c2" }, { x: OBSERVED, label: `±${OBSERVED.toFixed(3)} observed`, tone: "c2" }]} empty="Shuffle to start" />
      <p class="isl-status">Orange bars are shuffles at least as extreme as what we saw. If they're common (a large p-value), the gap could easily be chance. The estimate wobbles a little between batches; with many shuffles it settles near 0.60.</p>
    </div>
  );
}

/** A/B test calculator: two-proportion z-test, 95% CI and a plain-English verdict. */
export function ABCalculator() {
  const [v, setV] = useState({ av: 2400, ao: 96, bv: 2380, bo: 131 });
  const set = (k: keyof typeof v) => (e: Event) => setV({ ...v, [k]: Math.max(0, Math.round(Number((e.target as HTMLInputElement).value) || 0)) });
  const valid = v.av > 0 && v.bv > 0 && v.ao <= v.av && v.bo <= v.bv && v.ao + v.bo > 0 && v.ao + v.bo < v.av + v.bv;
  const t = valid ? abTest({ visitors: v.av, orders: v.ao }, { visitors: v.bv, orders: v.bo }) : null;
  const need = t && t.pa > 0 && t.pb !== t.pa ? sampleSize(t.pa, t.pb) : null;
  const field = (k: keyof typeof v, label: string) => <label>{label}<input type="number" min="0" inputMode="numeric" value={v[k]} onInput={set(k)} /></label>;
  return (
    <div class="pg">
      <div class="st-ab">
        <fieldset><legend>A: current checkout</legend><div class="te-filters">{field("av", "Visitors")}{field("ao", "Orders")}</div></fieldset>
        <fieldset><legend>B: with “Order again”</legend><div class="te-filters">{field("bv", "Visitors")}{field("bo", "Orders")}</div></fieldset>
      </div>
      {!t ? <p class="cp-verdict cp-bad" aria-live="polite">Enter visitors above 0, and orders no larger than visitors.</p> : <>
        <div class="db-tiles" aria-live="polite">
          <Tile k="A converts" v={pct(t.pa, 2)} s={`${v.ao} of ${v.av}`} />
          <Tile k="B converts" v={pct(t.pb, 2)} s={`lift ${t.lift >= 0 ? "+" : ""}${pct(t.lift)}`} />
          <Tile k="p-value" v={t.p < 0.0001 ? "< 0.0001" : t.p.toFixed(4)} s={`z = ${t.z.toFixed(2)}`} />
        </div>
        <p class={`cp-verdict ${t.p < 0.05 ? "cp-best" : "cp-ok"}`} aria-live="polite">
          <b>{t.p < 0.05 ? (t.diff > 0 ? "B wins." : "A wins.") : "No clear winner yet."}</b> The difference in conversion is {t.diff >= 0 ? "+" : ""}{pct(t.diff, 2)} (95% CI {pct(t.low, 2)} to {pct(t.high, 2)}).
          {t.p >= 0.05 && need && <> To reliably detect a change this size you'd need about {need.toLocaleString("en-US")} visitors per version.</>}
        </p>
      </>}
    </div>
  );
}

