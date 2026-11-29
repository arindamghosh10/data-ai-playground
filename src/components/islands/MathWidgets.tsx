/** Interactive widgets for the Math for ML track. */
import { useState } from "preact/hooks";
import { H, PAD, ticksFor, W, YAxis, niceScale, yScale } from "./chartkit";
import { bayes, CUSTOMERS, descend, DRINKS, FEATURES, grad, LEARNING_RATES, loss, LOYALTY_WEIGHTS, matVec, recommend, revenue, revenueSlope, W_BEST } from "../../lib/mathlab";
import "./islands.css";

const Tile = ({ k, v, s }: { k: string; v: string; s?: string }) => <div class="db-tile"><span class="db-k">{k}</span><b class="db-v">{v}</b>{s && <span class="db-s">{s}</span>}</div>;
const Slider = ({ label, value, min, max, step, onInput, fmt = String }: { label: string; value: number; min: number; max: number; step: number; onInput: (v: number) => void; fmt?: (v: number) => string }) => (
  <label class="st-slider"><span>{label}: <b>{fmt(value)}</b></span>
    <input type="range" min={min} max={max} step={step} value={value} onInput={(e) => onInput(Number((e.target as HTMLInputElement).value))} />
  </label>
);
const num = (v: number, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toString().replace("-", "−");

/** Vectors: your taste as an arrow; drinks ranked by cosine similarity. */
export function TasteVectors() {
  const [s, setS] = useState(5);
  const [w, setW] = useState(2);
  const you = [s, w];
  const ranked = recommend(you);
  const zero = s === 0 && w === 0;
  const size = 240, pad = 26, unit = (size - 2 * pad) / 7;
  const px = (x: number) => pad + x * unit, py = (y: number) => size - pad - y * unit;
  const arrow = (v: number[], cls: string) => {
    const [x, y] = v, len = Math.hypot(x, y) || 1, ux = x / len, uy = y / len, hx = px(x), hy = py(y);
    return <g class={cls}><line x1={px(0)} y1={py(0)} x2={hx - ux * 6} y2={hy + uy * 6} /><path d={`M${hx},${hy} L${hx - ux * 10 - uy * 5},${hy + uy * 10 - ux * 5} L${hx - ux * 10 + uy * 5},${hy + uy * 10 + ux * 5} Z`} /></g>;
  };
  return (
    <div class="pg">
      <div class="mw-two">
        <svg viewBox={`0 0 ${size} ${size}`} class="mw-plane" role="img" aria-label={`Your taste vector [${s}, ${w}] and five drinks`}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <g><line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(7)} class="cp-grid" /><line x1={px(0)} x2={px(7)} y1={py(i)} y2={py(i)} class="cp-grid" /></g>)}
          <text x={px(7)} y={size - 6} text-anchor="end" class="cp-tick">strength →</text>
          <text x={4} y={pad - 10} class="cp-tick">↑ sweetness</text>
          {DRINKS.map((d) => <g>{arrow(d.v, d.name === ranked[0].name && !zero ? "mw-arrow mw-best" : "mw-arrow mw-muted")}<text x={px(d.v[0]) + 5} y={py(d.v[1]) - 5} class="cp-tick mw-name">{d.name}</text></g>)}
          {!zero && arrow(you, "mw-arrow mw-you")}
          {!zero && <text x={px(s) + 6} y={py(w) + 14} class="cp-label mw-youlabel">you</text>}
        </svg>
        <div class="pg">
          <Slider label="Strength you like" value={s} min={0} max={6} step={1} onInput={setS} />
          <Slider label="Sweetness you like" value={w} min={0} max={6} step={1} onInput={setW} />
          {zero ? <p class="cp-verdict cp-ok">A zero vector has no direction. Move a slider.</p> : (
            <ol class="mw-rank" aria-live="polite">
              {ranked.map((d, i) => <li class={i === 0 ? "mw-top" : ""}><span>{d.name}</span><span class="mw-bar" style={`--w:${Math.max(0, d.sim) * 100}%`} /><b>{d.sim.toFixed(3)}</b></li>)}
            </ol>
          )}
        </div>
      </div>
      {!zero && <p class="isl-status">Recommended: <b>{ranked[0].name}</b>, the drink whose arrow points most nearly the same way as yours (highest cosine similarity).</p>}
    </div>
  );
}

/** Matrices: weights × the customer matrix = a score for every customer. */
export function MatrixScorer() {
  const [w, setW] = useState<number[]>([...LOYALTY_WEIGHTS]);
  const [sel, setSel] = useState(0);
  const X = CUSTOMERS.map((c) => c.v);
  const scores = matVec(X, w);
  const top = scores.indexOf(Math.max(...scores));
  const setAt = (i: number) => (v: number) => setW(w.map((x, j) => (j === i ? v : x)));
  return (
    <div class="pg">
      <div class="mw-weights">
        {FEATURES.map((f, i) => <Slider label={`weight for ${f}`} value={w[i]} min={-1} max={3} step={0.1} onInput={setAt(i)} fmt={(v) => num(v, 1)} />)}
      </div>
      <div class="isl-result">
        <table class="mw-table">
          <thead><tr><th>customer</th><th class="n">visits</th><th class="n">spend $</th><th class="n">days</th><th class="n">score</th></tr></thead>
          <tbody>
            {CUSTOMERS.map((c, i) => (
              <tr class={i === sel ? "mw-sel" : ""}>
                <td><button type="button" class="mw-rowbtn" aria-pressed={i === sel} onClick={() => setSel(i)} aria-label={c.name}>{c.name.split(" ")[0]}</button></td>
                {c.v.map((x) => <td class="n">{x}</td>)}
                <td class="n"><b>{num(scores[i])}</b>{i === top && " ★"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="cp-verdict cp-ok" aria-live="polite"><b>{CUSTOMERS[sel].name.split(" ")[0]}:</b> {X[sel].map((x, j) => `${x} × ${num(w[j], 1)}`).join(" + ")} = <b>{num(scores[sel])}</b>. One row times the weight vector; the matrix does all four rows at once. ★ = highest score.</p>
    </div>
  );
}

/** Slopes & derivatives: the tangent to the revenue curve at a chosen price. */
export function DerivativeExplorer() {
  const [p, setP] = useState(3);
  const slope = revenueSlope(p), r = revenue(p);
  const lo = 0, hi = 10, { max } = niceScale(0, 520);
  const x = (v: number) => PAD.l + ((v - lo) / (hi - lo)) * (W - PAD.l - PAD.r);
  const y = yScale(0, max);
  const curve = Array.from({ length: 101 }, (_, i) => i / 10).map((v) => `${x(v)},${y(revenue(v))}`).join(" ");
  const t0 = Math.max(lo, p - 1.6), t1 = Math.min(hi, p + 1.6);
  const clampY = (v: number) => Math.max(-40, Math.min(max + 40, v));
  return (
    <div class="pg">
      <Slider label="Price per cup" value={p} min={0.5} max={9.5} step={0.5} onInput={setP} fmt={(v) => `$${v.toFixed(2)}`} />
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Revenue curve with the tangent at $${p}; slope ${slope}`}>
          <defs><clipPath id="mw-clip"><rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} /></clipPath></defs>
          <YAxis min={0} max={max} fmt={(v) => `$${v}`} />
          {ticksFor(0, 10, 5).map((t) => <text x={x(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">${t}</text>)}
          <polyline points={curve} class="ck-line ck-stroke-c1" />
          <line x1={x(t0)} y1={y(clampY(r + slope * (t0 - p)))} x2={x(t1)} y2={y(clampY(r + slope * (t1 - p)))} class="mw-tangent" clip-path="url(#mw-clip)" />
          <circle cx={x(p)} cy={y(r)} r="6" class="ck-dot ck-c2" />
        </svg>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Revenue" v={`$${r.toFixed(0)}`} s={`${200 - 20 * p} cups × $${p.toFixed(2)}`} />
        <Tile k="Slope" v={num(slope, 0)} s="$ per $1 of price" />
        <Tile k="Advice" v={slope > 0 ? "Raise" : slope < 0 ? "Lower" : "Best"} s={slope > 0 ? "revenue still rising" : slope < 0 ? "revenue falling" : "the top: slope 0"} />
      </div>
    </div>
  );
}

/** Gradients: gradient descent on the loss curve, with three learning rates. */
export function GradientLab() {
  const [lrKey, setLrKey] = useState<keyof typeof LEARNING_RATES>("good");
  const [steps, setSteps] = useState(0);
  const ws = descend(LEARNING_RATES[lrKey], steps);
  const cur = ws[ws.length - 1];
  const lo = -1, hi = 7, { max } = niceScale(0, loss(hi));
  const x = (v: number) => PAD.l + ((v - lo) / (hi - lo)) * (W - PAD.l - PAD.r);
  const y = yScale(0, max);
  const inView = (v: number) => v >= lo && v <= hi && loss(v) <= max;
  const curve = Array.from({ length: 161 }, (_, i) => lo + (i * (hi - lo)) / 160).filter((v) => loss(v) <= max).map((v) => `${x(v)},${y(loss(v))}`).join(" ");
  const shown = ws.filter(inView);
  return (
    <div class="pg">
      <div class="row">
        <div class="isl-tabs" role="group" aria-label="Learning rate">
          {(Object.keys(LEARNING_RATES) as (keyof typeof LEARNING_RATES)[]).map((k) => <button type="button" class="isl-tab" aria-selected={lrKey === k} onClick={() => { setLrKey(k); setSteps(0); }}>{k} ({LEARNING_RATES[k]})</button>)}
        </div>
      </div>
      <div class="row">
        <button type="button" class="btn small" onClick={() => setSteps(steps + 1)} disabled={steps >= 60}>Take 1 step</button>
        <button type="button" class="btn ghost small" onClick={() => setSteps(Math.min(60, steps + 10))} disabled={steps >= 60}>10 steps</button>
        <button type="button" class="btn ghost small" onClick={() => setSteps(0)} disabled={!steps}>Reset</button>
      </div>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Loss curve; after ${steps} steps w = ${cur.toFixed(3)}`}>
          <YAxis min={0} max={max} fmt={(v) => String(v)} />
          {ticksFor(lo, hi, 8).map((t) => <text x={x(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{t}</text>)}
          <text x={W - PAD.r} y={H - PAD.b + 34} text-anchor="end" class="cp-tick">w →</text>
          <polyline points={curve} class="ck-line mw-loss" />
          <line x1={x(W_BEST)} x2={x(W_BEST)} y1={PAD.t} y2={H - PAD.b} class="ck-mline ck-m-ink" />
          {shown.length > 1 && <polyline points={shown.map((v) => `${x(v)},${y(loss(v))}`).join(" ")} class="ck-line ck-stroke-c1 mw-path" />}
          {shown.map((v, i) => <circle cx={x(v)} cy={y(loss(v))} r={i === shown.length - 1 && v === cur ? 7 : 4.5} class={`ck-dot ${v === cur ? "ck-c2" : "ck-c1"}`} />)}
        </svg>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Steps" v={String(steps)} />
        <Tile k="w" v={num(cur, 3)} s={`best: ${W_BEST.toFixed(3)}`} />
        <Tile k="Loss" v={loss(cur) > 1e6 ? "huge" : num(loss(cur), 1)} s={`gradient ${num(grad(cur), 1)}`} />
      </div>
      <p class="isl-status">{!inView(cur) ? "w has jumped off the chart: the steps are too big and keep overshooting further." : lrKey === "too big" && steps > 2 ? "Each step overshoots the bottom and lands a little higher on the other side: the loss grows." : lrKey === "slow" ? "Small steps: safe, but it takes many of them." : "The dashed line is the best w. Each step moves against the gradient, downhill."}</p>
    </div>
  );
}

/** Probability: Bayes' rule with natural frequencies (out of 10,000 orders). */
export function BayesLab() {
  const [base, setBase] = useState(1);
  const [sens, setSens] = useState(95);
  const [fa, setFa] = useState(5);
  const b = bayes({ base: base / 100, sensitivity: sens / 100, falseAlarm: fa / 100 });
  const flagged = b.caught + b.falseAlarms;
  const fmt = (v: number) => Math.round(v).toLocaleString("en-US");
  return (
    <div class="pg">
      <Slider label="Orders that are fraud" value={base} min={0.1} max={20} step={0.1} onInput={setBase} fmt={(v) => `${v.toFixed(1)}%`} />
      <Slider label="Fraud the model catches" value={sens} min={50} max={100} step={1} onInput={setSens} fmt={(v) => `${v}%`} />
      <Slider label="Good orders wrongly flagged" value={fa} min={0} max={20} step={0.5} onInput={setFa} fmt={(v) => `${v}%`} />
      <div class="isl-result">
        <table class="mw-table">
          <caption class="mw-cap">Out of 10,000 orders</caption>
          <thead><tr><th></th><th class="n">flagged</th><th class="n">not flagged</th></tr></thead>
          <tbody>
            <tr><td>fraud ({fmt(b.fraud)})</td><td class="n"><i class="ck-sw ck-c1" /> <b>{fmt(b.caught)}</b></td><td class="n">{fmt(b.missed)}</td></tr>
            <tr><td>good ({fmt(b.legit)})</td><td class="n"><i class="ck-sw ck-c2" /> <b>{fmt(b.falseAlarms)}</b></td><td class="n">{fmt(b.cleared)}</td></tr>
          </tbody>
        </table>
      </div>
      {flagged > 0 ? <>
        <div class="mw-stack" role="img" aria-label={`Of ${fmt(flagged)} flagged orders, ${fmt(b.caught)} are fraud and ${fmt(b.falseAlarms)} are good`}>
          <span class="mw-s1" style={`flex:${b.caught}`} /><span class="mw-s2" style={`flex:${b.falseAlarms}`} />
        </div>
        <p class="ck-legend"><span class="ck-key"><i class="ck-sw ck-c1" />fraud, flagged</span><span class="ck-key"><i class="ck-sw ck-c2" />good, flagged (false alarm)</span></p>
        <p class="cp-verdict cp-ok" aria-live="polite"><b>P(fraud | flagged) = {(b.posterior * 100).toFixed(1)}%.</b> Of {fmt(flagged)} flagged orders, {fmt(b.caught)} are really fraud.{b.posterior < 0.5 && " Most alerts are false alarms, because good orders vastly outnumber fraud."}</p>
      </> : <p class="cp-verdict cp-ok">Nothing is flagged with these settings.</p>}
    </div>
  );
}
