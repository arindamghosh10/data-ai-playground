/** Interactive widgets for the Machine learning track, part 2: clustering and the model-building workflow. */
import { useMemo, useState } from "preact/hooks";
import { H, PAD, ticksFor, W, YAxis, yScale } from "./chartkit";
import { Slider, Tile, num } from "./MLWidgets";
import { assign, inertia, moveCenters, type Pt } from "../../lib/mllab";
import { cvAt, FEATURE_OPTIONS, featureR2, KM_PTS, KM_RAW, kmStart, PIPE_START, PIPE_STEPS, POLY_TEST, POLY_TRAIN, polyAt, splitAt, unscale } from "../../lib/mlwidgets";
import "./islands.css";

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** k-means, one step at a time: assign each member to the nearest center, then move the centers. */
export function KMeansLab() {
  const [k, setK] = useState(3);
  const [seed, setSeed] = useState(1);
  const [centers, setCenters] = useState<Pt[]>(() => kmStart(3, 1));
  const [labels, setLabels] = useState<number[] | null>(null);
  const [phase, setPhase] = useState<"assign" | "move">("assign");
  const [steps, setSteps] = useState(0);
  const restart = (nk: number, ns: number) => { setK(nk); setSeed(ns); setCenters(kmStart(nk, ns)); setLabels(null); setPhase("assign"); setSteps(0); };
  const stable = labels !== null && phase === "assign" && assign(KM_PTS, centers).every((l, i) => l === labels[i]);
  const step = () => {
    if (phase === "assign") { setLabels(assign(KM_PTS, centers)); setPhase("move"); }
    else { setCenters(moveCenters(KM_PTS, labels!, centers)); setPhase("assign"); }
    setSteps(steps + 1);
  };
  const finish = () => {
    let c = centers, l = labels ?? assign(KM_PTS, c);
    for (let i = 0; i < 50; i++) { c = moveCenters(KM_PTS, l, c); const nl = assign(KM_PTS, c); if (nl.every((v, j) => v === l[j])) { l = nl; break; } l = nl; }
    setCenters(c); setLabels(l); setPhase("assign"); setSteps(steps + 1);
  };
  const x0 = 0, x1 = 24, y0 = 0, y1 = 60;
  const x = (v: number) => PAD.l + ((v - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const y = yScale(y0, y1);
  const sizes = labels ? centers.map((_, c) => labels.filter((l) => l === c).length) : [];
  return (
    <div class="pg">
      <div class="row">
        <div class="isl-tabs" role="group" aria-label="Number of clusters k">
          {[2, 3, 4].map((v) => <button type="button" class="isl-tab" aria-selected={k === v} onClick={() => restart(v, seed)}>k = {v}</button>)}
        </div>
      </div>
      <div class="row">
        <button type="button" class="btn small" onClick={step} disabled={stable}>{phase === "assign" ? "1. Assign to nearest center" : "2. Move centers"}</button>
        <button type="button" class="btn ghost small" onClick={finish} disabled={stable}>Run to the end</button>
        <button type="button" class="btn ghost small" onClick={() => restart(k, seed + 1)}>New random start</button>
      </div>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${KM_RAW.length} members by visits and average spend, ${labels ? `in ${k} groups of ${sizes.join(", ")}` : "not yet grouped"}`}>
          <YAxis min={y0} max={y1} fmt={(v) => `$${v}`} />
          {ticksFor(x0, x1, 7).map((t) => <text x={x(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{t}</text>)}
          <text x={W - PAD.r} y={H - PAD.b + 34} text-anchor="end" class="cp-tick">visits per month →</text>
          {KM_RAW.map((p, i) => <circle cx={x(p[0])} cy={y(Math.min(y1, p[1]))} r="3.5" class={labels ? `ml-k${labels[i]}` : "ml-k-none"} />)}
          {centers.map((c, i) => { const [cx, cyv] = unscale(c); return <g class={`ml-center ml-k${i}`}><circle cx={x(cx)} cy={y(Math.min(y1, cyv))} r="11" /><text x={x(cx)} y={y(Math.min(y1, cyv)) + 4.5} text-anchor="middle">{"ABCD"[i]}</text></g>; })}
        </svg>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Steps" v={String(steps)} />
        <Tile k="Group sizes" v={labels ? sizes.join(" · ") : "–"} />
        <Tile k="Inertia" v={labels ? num(inertia(KM_PTS, labels, centers), 0) : "–"} s="total squared distance (scaled)" />
      </div>
      <p class="isl-status">{stable ? "Done: no member changes group any more. The centers (letters) sit in the middle of their groups." : labels === null ? "The letters are the starting centers, picked at random among the members. Press step 1." : phase === "move" ? "Every member now has the color of its nearest center. Next: move each center to the middle of its group." : "Centers moved. Assign again: some members may switch groups."}</p>
    </div>
  );
}

/** Overfitting: fit polynomials of growing degree to 12 days; compare errors on 12 training days and other days. */
export function OverfitLab() {
  const [deg, setDeg] = useState(1);
  const fit = useMemo(() => polyAt(deg), [deg]);
  const x0 = -4, x1 = 30, y0 = 100, y1 = 280;
  const x = (v: number) => PAD.l + ((v - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const y = yScale(y0, y1);
  const tLo = Math.min(...POLY_TRAIN.map((d) => d.temp_c)), tHi = Math.max(...POLY_TRAIN.map((d) => d.temp_c));
  const curve = Array.from({ length: 161 }, (_, i) => tLo + (i * (tHi - tLo)) / 160).map((t) => `${x(t)},${y(Math.max(y0 - 30, Math.min(y1 + 30, fit.f(t))))}`).join(" ");
  const verdict = deg === 1 ? ["cp-bad", "Underfit: a straight line can't follow the U-shape. Errors are high on both sets."] : deg <= 3 ? ["cp-best", "Good fit: the curve follows the real pattern, and the error on new days is low."] : fit.test > 2 * fit.train ? ["cp-bad", "Overfit: the curve bends to pass near every training day, and misses new days badly."] : ["cp-ok", "Getting wiggly: training error keeps falling, but new days don't improve."];
  return (
    <div class="pg">
      <Slider label="Polynomial degree (model complexity)" value={deg} min={1} max={9} step={1} onInput={setDeg} />
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Degree ${deg} curve through 12 training days; training error ${num(fit.train, 1)}, new-day error ${num(fit.test, 1)}`}>
          <defs><clipPath id="ml-clip-poly"><rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} /></clipPath></defs>
          <YAxis min={y0} max={y1} fmt={String} />
          {ticksFor(0, 30, 6).map((t) => <text x={x(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{t}°C</text>)}
          {POLY_TEST.map((d) => <circle cx={x(d.temp_c)} cy={y(d.cups)} r="3.5" class="ml-k-none" />)}
          <polyline points={curve} class="ck-line ck-stroke-c2" clip-path="url(#ml-clip-poly)" />
          {POLY_TRAIN.map((d) => <circle cx={x(d.temp_c)} cy={y(d.cups)} r="6" class="ck-dot ck-c1" />)}
        </svg>
      </div>
      <p class="ck-legend"><span class="ck-key"><i class="ck-sw ck-c1" />12 training days</span><span class="ck-key"><i class="ck-sw ml-sw-muted" />{POLY_TEST.length} new days</span></p>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Error on training days" v={`${num(fit.train, 1)} cups`} s="average miss" />
        <Tile k="Error on new days" v={fit.test > 999 ? "huge" : `${num(fit.test, 1)} cups`} s="average miss" />
      </div>
      <p class={`cp-verdict ${verdict[0]}`} aria-live="polite">{verdict[1]}</p>
    </div>
  );
}

/** Train/test split: change the test share and the shuffle; watch an unlimited tree's two scores. */
export function SplitLab() {
  const [share, setShare] = useState(0.25);
  const [seed, setSeed] = useState(1);
  const s = useMemo(() => splitAt(share, seed), [share, seed]);
  return (
    <div class="pg">
      <Slider label="Test share" value={share} min={0.1} max={0.5} step={0.05} onInput={setShare} fmt={pct} />
      <div class="row">
        <button type="button" class="btn ghost small" onClick={() => setSeed(seed + 1)}>Shuffle again (random_state = {seed + 1})</button>
      </div>
      <div class="ml-bar" role="img" aria-label={`${s.nTrain} training members and ${s.nTest} test members`}>
        <span class="ml-bar-train" style={`flex:${s.nTrain}`}>train {s.nTrain}</span><span class="ml-bar-test" style={`flex:${s.nTest}`}>test {s.nTest}</span>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Churn rate" v={`${pct(s.trainRate)} · ${pct(s.testRate)}`} s="train · test" />
        <Tile k="Train accuracy" v={s.train.toFixed(3)} s="an unlimited tree" />
        <Tile k="Test accuracy" v={s.test.toFixed(3)} s="the honest number" />
      </div>
      <p class="isl-status">Train accuracy is always (nearly) perfect: the tree memorized those members. Shuffle again and the test score moves: with only {s.nTest} test members, luck matters. Without stratify, the churn rates in the two parts differ too.</p>
    </div>
  );
}

/** Cross-validation: pick k and a model; see each fold's score and the mean ± spread. */
export function KFoldLab() {
  const [k, setK] = useState(5);
  const [depth, setDepth] = useState(3);
  const cv = useMemo(() => cvAt(k, depth), [k, depth]);
  const depths: [number, string][] = [[1, "depth 1"], [3, "depth 3"], [8, "depth 8"], [30, "unlimited"]];
  return (
    <div class="pg">
      <div class="row">
        <div class="isl-tabs" role="group" aria-label="Number of folds">
          {[3, 5, 10].map((v) => <button type="button" class="isl-tab" aria-selected={k === v} onClick={() => setK(v)}>{v} folds</button>)}
        </div>
        <div class="isl-tabs" role="group" aria-label="Tree depth">
          {depths.map(([d, l]) => <button type="button" class="isl-tab" aria-selected={depth === d} onClick={() => setDepth(d)}>{l}</button>)}
        </div>
      </div>
      <div class="isl-result">
        <table class="mw-table ml-folds">
          <caption class="mw-cap">Each round tests on one part (■) and trains on the rest</caption>
          <tbody>
            {cv.scores.map((sc, f) => (
              <tr><th scope="row">round {f + 1}</th><td class="ml-strip" aria-label={`part ${f + 1} of ${k} is the test part`}>{Array.from({ length: k }, (_, p) => <span class={p === f ? "ml-cell ml-cell-test" : "ml-cell"} />)}</td><td class="n"><b>{sc.toFixed(3)}</b></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Mean accuracy" v={cv.mean.toFixed(3)} />
        <Tile k="Spread (std)" v={`± ${cv.sd.toFixed(3)}`} />
        <Tile k="Lowest · highest" v={`${Math.min(...cv.scores).toFixed(3)} · ${Math.max(...cv.scores).toFixed(3)}`} />
      </div>
      <p class="isl-status">Compare the depths by their mean: that's how you choose settings without touching the final test set.</p>
    </div>
  );
}

/** Feature engineering: choose features for a linear model and watch the test R². */
export function FeatureLab() {
  const [on, setOn] = useState<string[]>(["weekday", "temp", "rain", "promo"]);
  const score = featureR2(on);
  const toggle = (id: string) => setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]);
  return (
    <div class="pg">
      <fieldset class="ml-feats">
        <legend>Features for a linear regression of cups sold</legend>
        {FEATURE_OPTIONS.map((o) => <label class="ml-check"><input type="checkbox" checked={on.includes(o.id)} onChange={() => toggle(o.id)} /> {o.label}</label>)}
      </fieldset>
      <div class="ml-meter" role="img" aria-label={`Test R² ${score.toFixed(3)}`}><span style={`--w:${Math.max(0, score) * 100}%`} /></div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Test R²" v={score.toFixed(3)} s="share of variation explained on 60 test days" />
        <Tile k="Features used" v={String(on.length)} />
      </div>
      <p class={`cp-verdict ${score > 0.85 ? "cp-best" : score > 0.6 ? "cp-ok" : "cp-bad"}`} aria-live="polite">{score > 0.85 ? "Excellent: weekend and (temperature − 12)² describe what really drives sales." : on.includes("weekday") && !on.includes("weekend") ? "Try swapping weekday (0–6) for weekend (0/1)." : !on.includes("temp2") ? "Now add (temperature − 12)²: cups rise on both cold and hot days." : "Keep going: which features describe sales best?"}</p>
    </div>
  );
}

/** Pipelines: put the workflow steps in order (buttons, so it works with a keyboard and on a phone). */
export function PipelineOrder() {
  const [items, setItems] = useState<string[]>(PIPE_START);
  const [checked, setChecked] = useState(false);
  const move = (i: number, d: -1 | 1) => { const n = [...items]; [n[i], n[i + d]] = [n[i + d], n[i]]; setItems(n); setChecked(false); };
  const right = items.every((s, i) => s === PIPE_STEPS[i]);
  return (
    <div class="pg">
      <ol class="ml-order">
        {items.map((s, i) => (
          <li class={checked ? (s === PIPE_STEPS[i] ? "ml-right" : "ml-wrong") : ""}>
            <span>{s}</span>
            <span class="ml-arrows">
              <button type="button" class="btn ghost small" aria-label={`Move "${s}" up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" class="btn ghost small" aria-label={`Move "${s}" down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
            </span>
          </li>
        ))}
      </ol>
      <div class="row">
        <button type="button" class="btn small" onClick={() => setChecked(true)}>Check the order</button>
        <button type="button" class="btn ghost small" onClick={() => { setItems(PIPE_START); setChecked(false); }}>Start over</button>
      </div>
      {checked && <p class={`cp-verdict ${right ? "cp-best" : "cp-bad"}`} aria-live="polite">{right ? "✓ Right. Split before fitting anything, so the scaler and the model learn from training data only; then the test score is honest." : "Not yet: the steps in red are in the wrong place. Hint: nothing may learn from the test set."}</p>}
    </div>
  );
}
