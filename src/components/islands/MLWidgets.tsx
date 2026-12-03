/** Interactive widgets for the Machine learning track, part 1: what ML is, and supervised models. */
import { useMemo, useState } from "preact/hooks";
import { H, PAD, ticksFor, W, YAxis, niceScale, yScale } from "./chartkit";
import { sigmoid } from "../../lib/mllab";
import { churnScore, FOREST_MAX, forestAt, KIND_LABELS, LINE_BEST, lineMse, LXS, LYS, metricsAt, type MLKind, SCENARIOS, singleDeepTree, treeAt, treeLines } from "../../lib/mlwidgets";
import "./islands.css";

export const Tile = ({ k, v, s }: { k: string; v: string; s?: string }) => <div class="db-tile"><span class="db-k">{k}</span><b class="db-v">{v}</b>{s && <span class="db-s">{s}</span>}</div>;
export const Slider = ({ label, value, min, max, step, onInput, fmt = String }: { label: string; value: number; min: number; max: number; step: number; onInput: (v: number) => void; fmt?: (v: number) => string }) => (
  <label class="st-slider"><span>{label}: <b>{fmt(value)}</b></span>
    <input type="range" min={min} max={max} step={step} value={value} onInput={(e) => onInput(Number((e.target as HTMLInputElement).value))} />
  </label>
);
export const num = (v: number, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toString().replace("-", "−");
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** What is ML: sort six tasks into regression, classification, clustering or "no ML needed". */
export function IsItML() {
  const [picks, setPicks] = useState<(MLKind | null)[]>(SCENARIOS.map(() => null));
  const done = picks.filter((p, i) => p === SCENARIOS[i].kind).length;
  return (
    <div class="pg">
      <ol class="ml-quiz">
        {SCENARIOS.map((s, i) => {
          const p = picks[i], ok = p === s.kind;
          return (
            <li>
              <p class="ml-q">{s.text}</p>
              <div class="ml-choices" role="group" aria-label={`Task ${i + 1}: choose a type`}>
                {(Object.keys(KIND_LABELS) as MLKind[]).map((k) => (
                  <button type="button" class="btn small ghost" aria-pressed={p === k} onClick={() => setPicks(picks.map((x, j) => (j === i ? k : x)))}>{KIND_LABELS[k]}</button>
                ))}
              </div>
              {p && <p class={`cp-verdict ${ok ? "cp-best" : "cp-bad"}`} aria-live="polite">{ok ? "✓ " : "✗ Not quite. "}{ok ? s.why : "Is the answer a number, a category, a set of groups, or a fixed rule?"}</p>}
            </li>
          );
        })}
      </ol>
      <p class="isl-status" aria-live="polite">{done} of {SCENARIOS.length} right.{done === SCENARIOS.length && " You can tell when ML helps, and which kind."}</p>
    </div>
  );
}

/** Linear regression: fit a line by hand, then compare with least squares. */
export function FitLine() {
  const [b0, setB0] = useState(20);
  const [b1, setB1] = useState(1);
  const err = lineMse(b0, b1), best = lineMse(LINE_BEST[0], LINE_BEST[1]);
  const x0 = 0, x1 = 30, { max } = niceScale(0, Math.max(...LYS) * 1.1);
  const x = (v: number) => PAD.l + ((v - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const y = yScale(0, max);
  const cy = (v: number) => y(Math.max(-10, Math.min(max + 10, v)));
  const ratio = err / best;
  return (
    <div class="pg">
      <div class="mw-weights ml-two">
        <Slider label="Start (intercept)" value={b0} min={-40} max={60} step={1} onInput={setB0} />
        <Slider label="Slope (drinks per °C)" value={b1} min={-1} max={5} step={0.1} onInput={setB1} fmt={(v) => num(v, 1)} />
      </div>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Iced drinks against temperature with your line: ${num(b0, 0)} + ${num(b1, 1)} × temperature`}>
          <defs><clipPath id="ml-clip-line"><rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} /></clipPath></defs>
          <YAxis min={0} max={max} fmt={String} />
          {ticksFor(x0, x1, 6).map((t) => <text x={x(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{t}°C</text>)}
          <g clip-path="url(#ml-clip-line)">
            {LXS.map((v, i) => <line x1={x(v)} x2={x(v)} y1={y(LYS[i])} y2={cy(b0 + b1 * v)} class="ml-resid" />)}
            <line x1={x(x0)} y1={cy(b0 + b1 * x0)} x2={x(x1)} y2={cy(b0 + b1 * x1)} class="mw-tangent" />
          </g>
          {LXS.map((v, i) => <circle cx={x(v)} cy={y(LYS[i])} r="5" class="ck-dot ck-c1" />)}
        </svg>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Your line" v={`${num(b0, 0)} + ${num(b1, 1)}×temp`} />
        <Tile k="Mean squared error" v={num(err, 1)} s={`best possible: ${num(best, 1)}`} />
      </div>
      <div class="row">
        <button type="button" class="btn small" onClick={() => { setB0(Math.round(LINE_BEST[0])); setB1(Math.round(LINE_BEST[1] * 10) / 10); }}>Show the least-squares line</button>
      </div>
      <p class={`cp-verdict ${ratio < 1.05 ? "cp-best" : ratio < 2 ? "cp-ok" : "cp-bad"}`} aria-live="polite">{ratio < 1.05 ? `Spot on: this is (almost) the least-squares line, ${num(LINE_BEST[0], 1)} + ${num(LINE_BEST[1], 2)} × temperature. No other line has smaller squared errors.` : ratio < 2 ? "Close. The thin lines are the errors; make them short overall." : "Far off: the thin lines (errors) are long. Move the sliders to shrink them."}</p>
    </div>
  );
}

/** Logistic regression: one member's features → score → sigmoid → probability. */
export function SigmoidLab() {
  const [visits, setVisits] = useState(3);
  const [days, setDays] = useState(25);
  const [app, setApp] = useState(0);
  const [thr, setThr] = useState(0.5);
  const { p, z } = churnScore(visits, days, app);
  const lo = -8, hi = 8;
  const x = (v: number) => PAD.l + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (W - PAD.l - PAD.r);
  const y = yScale(0, 1);
  const curve = Array.from({ length: 121 }, (_, i) => lo + (i * (hi - lo)) / 120).map((v) => `${x(v)},${y(sigmoid(v))}`).join(" ");
  const churns = p >= thr;
  return (
    <div class="pg">
      <div class="mw-weights">
        <Slider label="Visits per month" value={visits} min={1} max={25} step={1} onInput={setVisits} />
        <Slider label="Days since last visit" value={days} min={0} max={60} step={1} onInput={setDays} />
        <Slider label="Threshold" value={thr} min={0.1} max={0.9} step={0.05} onInput={setThr} fmt={(v) => v.toFixed(2)} />
      </div>
      <label class="ml-check"><input type="checkbox" checked={app === 1} onChange={(e) => setApp((e.target as HTMLInputElement).checked ? 1 : 0)} /> Uses the app</label>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Sigmoid curve; score ${num(z, 1)} gives probability ${num(p)}`}>
          <YAxis min={0} max={1} fmt={(v) => v.toFixed(1)} />
          {ticksFor(lo, hi, 9).map((t) => <text x={x(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{num(t, 0)}</text>)}
          <text x={W - PAD.r} y={H - PAD.b + 34} text-anchor="end" class="cp-tick">score →</text>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(thr)} y2={y(thr)} class="ck-mline ck-m-ink" />
          <polyline points={curve} class="ck-line ck-stroke-c1" />
          <circle cx={x(z)} cy={y(p)} r="7" class="ck-dot ck-c2" />
        </svg>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Score" v={num(z, 2)} s="weighted sum of features" />
        <Tile k="P(churn)" v={num(p, 2)} s="sigmoid(score)" />
        <Tile k="Prediction" v={churns ? "Churns" : "Stays"} s={`threshold ${thr.toFixed(2)}`} />
      </div>
      <p class="isl-status">The model was fitted on all 360 members. More days away push the score up; more visits and using the app push it down. The dashed line is the threshold.</p>
    </div>
  );
}

/** Decision trees: grow deeper and watch the rules, train accuracy and test accuracy. */
export function TreeBuilder() {
  const [depth, setDepth] = useState(1);
  const r = useMemo(() => treeAt(depth), [depth]);
  const lines = treeLines(r.tree);
  const fmtRule = (t: string) => t.replace(/(\d+\.\d{2,})/, (m) => num(Number(m), 1));
  return (
    <div class="pg">
      <div class="isl-tabs" role="group" aria-label="Tree depth">
        {[1, 2, 3, 4].map((d) => <button type="button" class="isl-tab" aria-selected={depth === d} onClick={() => setDepth(d)}>depth {d}</button>)}
      </div>
      <ul class="ml-tree" aria-label={`Decision tree of depth ${depth}`}>
        {lines.map((l) => (
          <li style={`--d:${l.depth}`} class={l.leaf ? (l.text === "churns" ? "ml-leaf ml-churn" : "ml-leaf") : ""}>
            {l.leaf ? <><b>→ {l.text}</b> <span class="ml-muted">({l.n} members, {pct(l.p)} churned)</span></> : <>if <code>{fmtRule(l.text)}</code></>}
          </li>
        ))}
      </ul>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Leaves (rules)" v={String(lines.filter((l) => l.leaf).length)} />
        <Tile k="Train accuracy" v={r.train.toFixed(3)} s="270 members it learned from" />
        <Tile k="Test accuracy" v={r.test.toFixed(3)} s="90 members it never saw" />
      </div>
      <p class="isl-status">{depth >= 3 ? "Deeper trees fit the training members better, but test accuracy doesn't improve: extra rules start to describe noise." : "Each level adds a yes/no question. The tree picks the question that best separates churners from stayers."}</p>
    </div>
  );
}

/** Random forests: add trees and watch the votes and the test accuracy. */
export function ForestVote() {
  const [n, setN] = useState(1);
  const f = useMemo(() => forestAt(n), [n]);
  const deep = useMemo(() => singleDeepTree(), []);
  const avg = f.votes.reduce((a, b) => a + b, 0) / f.votes.length;
  return (
    <div class="pg">
      <Slider label="Trees in the forest" value={n} min={1} max={FOREST_MAX} step={1} onInput={setN} />
      <p class="ml-sub">Each square is one tree's vote for a new member (3 visits, away 25 days, no app). Darker = more sure they churn.</p>
      <div class="ml-votes" role="img" aria-label={`${n} tree votes, average ${num(avg)}`}>
        {f.votes.map((v) => <span class="ml-vote" style={`--p:${Math.round(v * 100)}%`} title={num(v)} />)}
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Forest says" v={`${num(avg)} → ${avg >= 0.5 ? "churns" : "stays"}`} s={`average of ${n} vote${n === 1 ? "" : "s"}`} />
        <Tile k="Forest test accuracy" v={f.test.toFixed(3)} s="90 test members" />
        <Tile k="One deep tree" v={deep.toFixed(3)} s="no depth limit" />
      </div>
      <p class="isl-status">{n < 10 ? "With few trees, the answer jumps around as you add each one." : "With many trees, the average settles down: individual trees' mistakes cancel out."}</p>
    </div>
  );
}

/** Evaluation metrics: move the threshold and watch the confusion matrix and metrics. */
export function ThresholdLab() {
  const [t, setT] = useState(0.5);
  const m = metricsAt(t);
  const flagged = m.tp + m.fp;
  return (
    <div class="pg">
      <Slider label="Threshold: flag a member if P(churn) ≥" value={t} min={0.05} max={0.95} step={0.05} onInput={setT} fmt={(v) => v.toFixed(2)} />
      <div class="isl-result">
        <table class="mw-table ml-cm">
          <caption class="mw-cap">90 test members</caption>
          <thead><tr><th>actual ↓ · predicted →</th><th class="n">stays</th><th class="n">churns</th></tr></thead>
          <tbody>
            <tr><th scope="row">stayed</th><td class="n ml-ok"><b>{m.tn}</b><small>right</small></td><td class="n ml-bad"><b>{m.fp}</b><small>false alarm</small></td></tr>
            <tr><th scope="row">churned</th><td class="n ml-bad"><b>{m.fn}</b><small>missed</small></td><td class="n ml-ok"><b>{m.tp}</b><small>right</small></td></tr>
          </tbody>
        </table>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Accuracy" v={m.accuracy.toFixed(3)} />
        <Tile k="Precision" v={flagged ? m.precision.toFixed(3) : "–"} s={`${m.tp} of ${flagged} flagged`} />
        <Tile k="Recall" v={m.recall.toFixed(3)} s={`${m.tp} of ${m.tp + m.fn} churners`} />
        <Tile k="F1" v={m.f1.toFixed(3)} />
      </div>
      <p class="isl-status">{t <= 0.3 ? "Low threshold: we catch most churners (high recall) but send more offers to people who would have stayed." : t >= 0.7 ? "High threshold: few false alarms (high precision), but we miss most churners." : "Moving the threshold trades precision for recall. The right choice depends on what each mistake costs."}</p>
    </div>
  );
}
