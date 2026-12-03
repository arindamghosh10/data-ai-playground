/** Interactive widgets for the Deep learning track, part 2: the training loop, embeddings, CNNs, attention. */
import { useState } from "preact/hooks";
import { H, PAD, ticksFor, W, YAxis, yScale } from "./chartkit";
import { Slider, Tile, num } from "./MLWidgets";
import { SEVEN } from "../../lib/dldata";
import { conv2d, KERNELS, type KernelId, maxPool, nearestItems, SENTENCE } from "../../lib/dllab";
import { attentionRow, EMB, earlyStop, embeddingGroups, LOOP_EPOCHS, loopRun } from "../../lib/dlwidgets";
import "./islands.css";

const pct = (v: number) => `${Math.round(v * 100)}%`;

const LOOP_LRS = [0.01, 0.05, 0.2, 1];
/** The training loop: scrub through epochs, watch training and validation loss, and see where early stopping would stop. */
export function TrainingLoopLab() {
  const [lr, setLr] = useState(0.2);
  const [epoch, setEpoch] = useState(LOOP_EPOCHS);
  const [stopping, setStopping] = useState(false);
  const run = loopRun(lr), es = earlyStop(run.val, 20);
  const end = stopping ? Math.min(epoch, es.stop) : epoch;
  const ymax = 0.8;
  const x = (e: number) => PAD.l + (e / LOOP_EPOCHS) * (W - PAD.l - PAD.r);
  const y = yScale(0, ymax);
  const path = (h: number[]) => h.slice(0, end + 1).map((v, e) => `${x(e)},${y(Math.min(ymax, v))}`).join(" ");
  const bestSoFar = run.val.slice(0, end + 1).reduce((b, v, e, a) => (v < a[b] ? e : b), 0);
  return (
    <div class="pg">
      <div class="isl-tabs" role="group" aria-label="Learning rate">
        {LOOP_LRS.map((v) => <button type="button" class="isl-tab" aria-selected={lr === v} onClick={() => setLr(v)}>lr {v}</button>)}
      </div>
      <div class="mw-weights">
        <Slider label="Epochs run" value={epoch} min={0} max={LOOP_EPOCHS} step={1} onInput={setEpoch} />
      </div>
      <label class="ml-check"><input type="checkbox" checked={stopping} onChange={(e) => setStopping((e.target as HTMLInputElement).checked)} /> Early stopping (patience 20 epochs)</label>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Training and validation loss over ${end} epochs at learning rate ${lr}. Best validation loss ${num(run.val[bestSoFar], 3)} at epoch ${bestSoFar}.`}>
          <YAxis min={0} max={ymax} fmt={(v) => num(v, 1)} />
          {ticksFor(0, LOOP_EPOCHS, 5).map((t) => <text x={x(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{t}</text>)}
          <text x={W - PAD.r} y={H - PAD.b + 34} text-anchor="end" class="cp-tick">epoch →</text>
          <polyline points={path(run.train)} class="ck-line ck-stroke-c1" />
          <polyline points={path(run.val)} class="ck-line ck-stroke-c2" />
          <line x1={x(bestSoFar)} x2={x(bestSoFar)} y1={PAD.t} y2={H - PAD.b} class="ck-mline ck-m-ink" />
          <text x={Math.min(x(bestSoFar) + 6, W - 120)} y={PAD.t + 12} class="ck-mtext">best: epoch {bestSoFar}</text>
        </svg>
        <div class="ck-legend"><span class="ck-key"><span class="ck-sw ck-c1" />training loss</span><span class="ck-key"><span class="ck-sw ck-c2" />validation loss</span></div>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Epoch" v={String(end)} s={stopping && end === es.stop && es.stop < LOOP_EPOCHS ? "stopped early" : undefined} />
        <Tile k="Training loss" v={num(run.train[end], 3)} />
        <Tile k="Validation loss" v={num(run.val[end], 3)} s={`best ${num(run.val[bestSoFar], 3)} at epoch ${bestSoFar}`} />
      </div>
      <p class="isl-status">{run.val[end] > run.val[bestSoFar] + 0.03 ? "Training loss keeps falling but validation loss is rising: the network is memorizing the 225 training tastings. Keep the best epoch's weights." : lr === 0.01 ? "With a small learning rate, 200 epochs aren't enough: both losses are still falling." : "Both losses are falling together: the network is still learning things that generalize."}</p>
    </div>
  );
}

/** Embeddings: a 2-D map of menu items learned from baskets; pick one to see its nearest neighbors. */
export function EmbeddingMap() {
  const [item, setItem] = useState("espresso");
  const groups = embeddingGroups();
  const near = nearestItems(item);
  const xs = EMB.map((e) => e.v[0]), ys = EMB.map((e) => e.v[1]);
  const pad = 0.6, x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  const x = (v: number) => PAD.l + ((v - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const y = yScale(y0, y1);
  const me = EMB.find((e) => e.name === item)!;
  return (
    <div class="pg">
      <label class="dl-select">Item: <select value={item} onChange={(e) => setItem((e.target as HTMLSelectElement).value)}>{EMB.map((e) => <option value={e.name}>{e.name}</option>)}</select></label>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Map of ${EMB.length} menu items by their 2-number embeddings. Nearest to ${item}: ${near.map((n) => n.name).join(", ")}.`}>
          <line x1={x(0)} x2={x(0)} y1={PAD.t} y2={H - PAD.b} class="ck-cross" />
          <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} class="ck-cross" />
          {near.map((n) => { const e = EMB.find((v) => v.name === n.name)!; return <line x1={x(me.v[0])} y1={y(me.v[1])} x2={x(e.v[0])} y2={y(e.v[1])} class="ck-mline ck-m-c2" />; })}
          {groups.map((g) => {
            const gx = x(g.at[0]), gy = y(g.at[1]);
            // Labels go right on the left half, left on the right half; a group with a close neighbor to its right labels to the left.
            const crowded = groups.some((o) => o !== g && x(o.at[0]) > gx && Math.hypot(x(o.at[0]) - gx, y(o.at[1]) - gy) < 70);
            const right = gx < W / 2 && !crowded;
            return (
              <g>
                <circle cx={gx} cy={gy} r="6" class={`ck-dot ${g.names.includes(item) ? "ck-c2" : "ck-c1"}`} />
                {g.names.map((n, i) => <text x={gx + (right ? 11 : -11)} y={gy - ((g.names.length - 1) * 14) / 2 + i * 14 + 4} text-anchor={right ? "start" : "end"} class={`ck-mtext dl-lbl ${n === item ? "dl-strong" : ""}`}>{n}</text>)}
              </g>
            );
          })}
        </svg>
      </div>
      <ol class="dl-near" aria-live="polite">
        {near.map((n) => <li><b>{n.name}</b> <span class="ml-muted">similarity {num(n.sim, 2)}</span></li>)}
      </ol>
      <p class="isl-status">Each item is just two numbers (its position). Nobody told the model which items go together; it learned it from 400 baskets. Items bought by the same kind of customer point the same way, so their similarity is close to 1.</p>
    </div>
  );
}

/** CNNs: draw on an 8×8 grid, pick a kernel, and see the feature map and the pooled map. */
export function ConvLab() {
  const [img, setImg] = useState<number[][]>(() => SEVEN.map((r) => [...r]));
  const [kid, setKid] = useState<KernelId>("vertical");
  const [sel, setSel] = useState<[number, number]>([0, 4]);
  const k = KERNELS[kid].k, out = conv2d(img, k), pooled = maxPool(out);
  const maxAbs = Math.max(1, ...out.flat().map(Math.abs));
  const fmt = (v: number) => (kid === "blur" ? num(v, 1) : num(v, 0));
  const toggle = (i: number, j: number) => setImg(img.map((r, a) => r.map((v, b) => (a === i && b === j ? 1 - v : v))));
  const inPatch = (i: number, j: number) => i >= sel[0] && i < sel[0] + 3 && j >= sel[1] && j < sel[1] + 3;
  const terms = [0, 1, 2].flatMap((a) => [0, 1, 2].map((b) => ({ w: k[a][b], v: img[sel[0] + a][sel[1] + b] }))).filter((t) => t.w !== 0 && t.v !== 0);
  return (
    <div class="pg">
      <div class="isl-tabs" role="group" aria-label="Kernel">
        {(Object.keys(KERNELS) as KernelId[]).map((id) => <button type="button" class="isl-tab" aria-selected={kid === id} onClick={() => setKid(id)}>{KERNELS[id].label}</button>)}
      </div>
      <div class="row">
        <button type="button" class="btn ghost small" onClick={() => setImg(SEVEN.map((r) => [...r]))}>Draw a 7</button>
        <button type="button" class="btn ghost small" onClick={() => setImg(SEVEN.map((r) => r.map(() => 0)))}>Clear</button>
      </div>
      <div class="dl-conv">
        <figure>
          <figcaption>Image (tap to draw)</figcaption>
          <div class="dl-grid dl-g8" role="group" aria-label="8 by 8 image">
            {img.map((r, i) => r.map((v, j) => <button type="button" class={`dl-px ${v ? "dl-ink" : ""} ${inPatch(i, j) ? "dl-patch" : ""}`} aria-pressed={v === 1} aria-label={`row ${i + 1}, column ${j + 1}`} onClick={() => toggle(i, j)} />))}
          </div>
        </figure>
        <figure>
          <figcaption>Kernel</figcaption>
          <div class="dl-grid dl-g3">{k.map((r) => r.map((w) => <span class="dl-cell">{kid === "blur" ? "1/9" : num(w, 0)}</span>))}</div>
        </figure>
        <figure>
          <figcaption>Feature map (tap a cell)</figcaption>
          <div class="dl-grid dl-g6" role="group" aria-label="6 by 6 feature map">
            {out.map((r, i) => r.map((v, j) => (
              <button type="button" class={`dl-cell dl-heat ${sel[0] === i && sel[1] === j ? "dl-sel" : ""}`} style={`--h:${Math.round((Math.abs(v) / maxAbs) * 70)}%;--c:${v < 0 ? "var(--chart-1)" : "var(--chart-2)"}`} aria-pressed={sel[0] === i && sel[1] === j} aria-label={`row ${i + 1}, column ${j + 1}: ${fmt(v)}`} onClick={() => setSel([i, j])}>{fmt(v)}</button>
            )))}
          </div>
        </figure>
        <figure>
          <figcaption>2 × 2 max pool</figcaption>
          <div class="dl-grid dl-g3">{pooled.map((r) => r.map((v) => <span class="dl-cell dl-heat" style={`--h:${Math.round((Math.abs(v) / maxAbs) * 70)}%;--c:${v < 0 ? "var(--chart-1)" : "var(--chart-2)"}`}>{fmt(v)}</span>))}</div>
        </figure>
      </div>
      <p class="isl-status" aria-live="polite">
        Cell ({sel[0] + 1}, {sel[1] + 1}) = sum of kernel × the highlighted 3 × 3 patch = {terms.length ? terms.map((t) => `${kid === "blur" ? "1/9" : num(t.w, 0)}×1`).join(" + ").replaceAll("+ -", "− ").replaceAll("+ −", "− ") : "0 (no ink under a nonzero weight)"}{terms.length ? ` = ${fmt(out[sel[0]][sel[1]])}` : ""}.
        {" "}{kid === "vertical" ? "Positive where ink is on the left of the patch, negative where it's on the right." : kid === "horizontal" ? "Positive where ink is on top of the patch, negative where it's below." : "Blur averages the patch: a softer copy of the image."}
      </p>
    </div>
  );
}

/** Attention: pick a word, see how much it attends to every other word. */
export function AttentionLab() {
  const [word, setWord] = useState("it");
  const [scale, setScale] = useState(true);
  const [causal, setCausal] = useState(false);
  const w = attentionRow(word, scale, causal);
  const top = w.indexOf(Math.max(...w));
  return (
    <div class="pg">
      <div class="dl-words" role="group" aria-label="Choose the word that is looking">
        {SENTENCE.map((s) => <button type="button" class="btn small ghost" aria-pressed={word === s} onClick={() => setWord(s)}>{s}</button>)}
      </div>
      <div class="row">
        <label class="ml-check"><input type="checkbox" checked={scale} onChange={(e) => setScale((e.target as HTMLInputElement).checked)} /> Divide scores by √3</label>
        <label class="ml-check"><input type="checkbox" checked={causal} onChange={(e) => setCausal((e.target as HTMLInputElement).checked)} /> Causal mask (no peeking ahead)</label>
      </div>
      <ul class="dl-bars" aria-live="polite" aria-label={`Attention from ${word}`}>
        {SENTENCE.map((s, i) => (
          <li class={i === top ? "dl-top" : ""}>
            <span class="dl-bar-label">{s}</span>
            <span class="att-bar"><span style={`width:${Math.round(w[i] * 100)}%`} /></span>
            <span class="dl-bar-val">{causal && i > SENTENCE.indexOf(word) ? "hidden" : num(w[i], 2)}</span>
          </li>
        ))}
      </ul>
      <p class="isl-status">&quot;{word}&quot; pays most attention to &quot;{SENTENCE[top]}&quot; ({pct(w[top])}). {word === "it" ? "That's how the model works out what \"it\" refers to." : causal ? "With the mask, a word can only look at itself and earlier words, as when a model writes text one word at a time." : "The weights always add up to 100%."}</p>
    </div>
  );
}
