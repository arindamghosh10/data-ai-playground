/** Interactive widgets for the Deep learning track, part 1: neurons, layers, activations, optimizers, backprop. */
import { useEffect, useState } from "preact/hooks";
import { H, PAD, ticksFor, W, YAxis, niceScale, yScale } from "./chartkit";
import { Slider, Tile, num } from "./MLWidgets";
import { ICED, SWEET_SPOT, TASTE } from "../../lib/dldata";
import { ACTS, type Act, BP, backward, forward, logLoss, type Net, type Optimizer } from "../../lib/dllab";
import { GRID, layersNet, neuronLine, neuronScore, optimizerRun, TRAINED } from "../../lib/dlwidgets";
import "./islands.css";

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** The neuron: move two weights and a bias, watch the 50% line and the accuracy on 200 customers. */
export function NeuronLab() {
  const [wTemp, setWTemp] = useState(1);
  const [wSun, setWSun] = useState(-1);
  const [bias, setBias] = useState(0);
  const { acc, loss } = neuronScore(wTemp, wSun, bias);
  const box = { x0: -4, x1: 36, y0: 0, y1: 12 };
  const x = (v: number) => PAD.l + ((v - box.x0) / (box.x1 - box.x0)) * (W - PAD.l - PAD.r);
  const y = yScale(box.y0, box.y1);
  const line = neuronLine(wTemp, wSun, bias, box);
  const trained = wTemp === TRAINED.wTemp && wSun === TRAINED.wSun && bias === TRAINED.bias;
  return (
    <div class="pg">
      <div class="mw-weights">
        <Slider label="Weight on temperature" value={wTemp} min={-2} max={6} step={0.01} onInput={setWTemp} fmt={(v) => num(v, 2)} />
        <Slider label="Weight on sun hours" value={wSun} min={-3} max={3} step={0.01} onInput={setWSun} fmt={(v) => num(v, 2)} />
        <Slider label="Bias" value={bias} min={-3} max={3} step={0.01} onInput={setBias} fmt={(v) => num(v, 2)} />
      </div>
      <div class="row">
        <button type="button" class="btn small" onClick={() => { setWTemp(TRAINED.wTemp); setWSun(TRAINED.wSun); setBias(TRAINED.bias); }} disabled={trained}>Use the trained weights</button>
      </div>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`200 customers by temperature and sun hours. The neuron's line ${line ? "splits them" : "is off the chart"}; accuracy ${pct(acc)}.`}>
          <YAxis min={box.y0} max={box.y1} fmt={(v) => `${v} h`} />
          {ticksFor(box.x0, box.x1, 8).map((t) => <text x={x(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{t}°</text>)}
          <text x={W - PAD.r} y={H - PAD.b + 34} text-anchor="end" class="cp-tick">temperature °C →</text>
          {ICED.map((d) => d.iced
            ? <circle cx={x(d.temp_c)} cy={y(d.sun_hours)} r="4" class="ck-dot ck-c2" />
            : <rect x={x(d.temp_c) - 3.5} y={y(d.sun_hours) - 3.5} width="7" height="7" class="ck-dot ck-c1" />)}
          {line && <line x1={x(line[0][0])} y1={y(line[0][1])} x2={x(line[1][0])} y2={y(line[1][1])} class="ck-mline ck-m-ink" />}
        </svg>
        <div class="ck-legend"><span class="ck-key"><span class="ck-sw ck-c2" style="border-radius:99px" />iced</span><span class="ck-key"><span class="ck-sw ck-c1" />hot</span><span class="ck-key">- - - 50% line</span></div>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Accuracy" v={pct(acc)} s="on all 200 customers" />
        <Tile k="Log loss" v={num(loss, 3)} s="lower is better" />
      </div>
      <p class="isl-status">{trained ? "These are the weights training found: the lowest loss. Both weights are positive: warm and sunny means iced." : acc >= 0.88 ? "Close to the trained neuron. Can you lower the loss further?" : "Drag the sliders until the dashed line separates the circles (iced) from the squares (hot)."}</p>
    </div>
  );
}

/** Layers: train a network with 1–8 hidden neurons in the browser and see the region it learns. */
export function LayersLab() {
  const [hidden, setHidden] = useState(1);
  const [ready, setReady] = useState<number | null>(null);
  useEffect(() => { setReady(null); const t = setTimeout(() => { layersNet(hidden); setReady(hidden); }, 30); return () => clearTimeout(t); }, [hidden]);
  const res = ready === hidden ? layersNet(hidden) : null;
  const x = (v: number) => PAD.l + (v / 10) * (W - PAD.l - PAD.r);
  const y = yScale(0, 10);
  const cw = (W - PAD.l - PAD.r) / GRID, ch = (H - PAD.t - PAD.b) / GRID;
  return (
    <div class="pg">
      <div class="isl-tabs" role="group" aria-label="Hidden neurons">
        {[1, 2, 4, 8].map((n) => <button type="button" class="isl-tab" aria-selected={hidden === n} onClick={() => setHidden(n)}>{n} hidden</button>)}
      </div>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`300 tastings by strength and sweetness. Liked drinks form a round sweet spot. ${res ? `With ${hidden} hidden neurons the network gets ${pct(res.acc)} right.` : "Training…"}`}>
          {res && res.grid.map((row, i) => row.map((p, j) => <rect x={PAD.l + j * cw} y={PAD.t + i * ch} width={cw + 0.5} height={ch + 0.5} class="dl-region" style={`--p:${Math.round(p * 45)}%`} />))}
          <YAxis min={0} max={10} fmt={String} />
          {ticksFor(0, 10, 6).map((t) => <text x={x(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{t}</text>)}
          <text x={W - PAD.r} y={H - PAD.b + 34} text-anchor="end" class="cp-tick">strength →</text>
          <text x={PAD.l + 4} y={PAD.t - 5} class="cp-tick">↑ sweetness</text>
          {TASTE.map((d) => d.liked
            ? <circle cx={x(d.strength)} cy={y(d.sweetness)} r="3.5" class="ck-dot ck-c2" />
            : <rect x={x(d.strength) - 3} y={y(d.sweetness) - 3} width="6" height="6" class="ck-dot ck-c1" />)}
          <ellipse cx={x(SWEET_SPOT.strength)} cy={y(SWEET_SPOT.sweetness)} rx={x(SWEET_SPOT.radius) - x(0)} ry={y(0) - y(SWEET_SPOT.radius)} class="dl-spot" />
        </svg>
        <div class="ck-legend"><span class="ck-key"><span class="ck-sw ck-c2" style="border-radius:99px" />liked</span><span class="ck-key"><span class="ck-sw ck-c1" />not liked</span><span class="ck-key"><span class="ck-sw dl-region-key" />network says &quot;liked&quot;</span></div>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Accuracy" v={res ? pct(res.acc) : "…"} s="on the 300 tastings" />
        <Tile k="Weights" v={res ? String(res.weights) : "…"} s={`2 → ${hidden} → 1, with biases`} />
      </div>
      <p class="isl-status">{!res ? "Training in your browser…" : hidden === 1 ? "One hidden neuron can only draw one straight edge. It can't wrap around the sweet spot." : hidden === 2 ? "Two edges make a band, still not a closed region." : "Now the edges close around the sweet spot (dotted circle: where liked drinks really are)."}</p>
    </div>
  );
}

/** Activation functions: the curve, its slope, and what the slope does after many layers. */
export function ActivationLab() {
  const [act, setAct] = useState<Act>("sigmoid");
  const [z, setZ] = useState(0);
  const [layers, setLayers] = useState(10);
  const A = ACTS[act];
  const lo = -5, hi = 5, ymin = act === "relu" || act === "identity" ? -5 : -1.2, ymax = act === "relu" || act === "identity" ? 5 : 1.2;
  const x = (v: number) => PAD.l + ((v - lo) / (hi - lo)) * (W - PAD.l - PAD.r);
  const y = yScale(ymin, ymax);
  const cy = (v: number) => y(Math.max(ymin, Math.min(ymax, v)));
  const pts = (f: (v: number) => number) => Array.from({ length: 201 }, (_, i) => lo + (i * (hi - lo)) / 200).map((v) => `${x(v)},${cy(f(v))}`).join(" ");
  const slope = A.d(z), signal = Math.abs(slope) ** layers;
  return (
    <div class="pg">
      <div class="isl-tabs" role="group" aria-label="Activation function">
        {(Object.keys(ACTS) as Act[]).map((k) => <button type="button" class="isl-tab" aria-selected={act === k} onClick={() => setAct(k)}>{ACTS[k].label}</button>)}
      </div>
      <div class="mw-weights ml-two">
        <Slider label="Input z" value={z} min={-5} max={5} step={0.1} onInput={setZ} fmt={(v) => num(v, 1)} />
        <Slider label="Layers" value={layers} min={1} max={20} step={1} onInput={setLayers} />
      </div>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${A.label}: at z = ${num(z, 1)} the output is ${num(A.f(z), 3)} and the slope is ${num(slope, 3)}`}>
          <YAxis min={ymin} max={ymax} fmt={(v) => num(v, 1)} />
          {ticksFor(lo, hi, 11).map((t) => <text x={x(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{num(t, 0)}</text>)}
          <text x={W - PAD.r} y={H - PAD.b + 34} text-anchor="end" class="cp-tick">z →</text>
          <polyline points={pts(A.d)} class="ck-line ck-stroke-c2 dl-dash" />
          <polyline points={pts(A.f)} class="ck-line ck-stroke-c1" />
          <circle cx={x(z)} cy={cy(A.f(z))} r="7" class="ck-dot ck-c1" />
        </svg>
        <div class="ck-legend"><span class="ck-key"><span class="ck-sw ck-c1" />output f(z)</span><span class="ck-key"><span class="ck-sw ck-c2" />slope f′(z), dashed</span></div>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Output" v={num(A.f(z), 3)} />
        <Tile k="Slope" v={num(slope, 3)} />
        <Tile k={`Signal after ${layers} layers`} v={signal === 0 ? "0" : signal < 0.001 ? signal.toExponential(1) : num(signal, 3)} s={`slope multiplied ${layers} times`} />
      </div>
      <p class="isl-status">{act === "sigmoid" ? "Sigmoid's slope is never above 0.25, so the learning signal shrinks with every layer: vanishing gradients." : act === "tanh" ? "Tanh's slope reaches 1 only at z = 0; far from 0 it shrinks fast." : act === "relu" ? "ReLU's slope is exactly 1 for any positive z, so the signal survives many layers. For negative z it's 0: that neuron is off." : "No activation: the slope is always 1, but stacked layers collapse into one straight line."}</p>
    </div>
  );
}

const OPTS: { id: Optimizer; label: string }[] = [{ id: "sgd", label: "SGD" }, { id: "momentum", label: "Momentum" }, { id: "adam", label: "Adam" }];
const LRS = [0.001, 0.01, 0.1, 1];
/** Optimizers and learning rates: train the same network and compare loss curves. */
export function OptimizerLab() {
  const [opt, setOpt] = useState<Optimizer>("sgd");
  const [lr, setLr] = useState(0.01);
  const cur = optimizerRun([opt, lr]), base = optimizerRun(["sgd", 0.01]);
  const ymax = 0.8;
  const x = (e: number) => PAD.l + (e / (cur.length - 1)) * (W - PAD.l - PAD.r);
  const y = yScale(0, ymax);
  const path = (h: number[]) => h.map((v, e) => `${x(e)},${y(Math.min(ymax, v))}`).join(" ");
  const last = cur[cur.length - 1];
  return (
    <div class="pg">
      <div class="isl-tabs" role="group" aria-label="Optimizer">
        {OPTS.map((o) => <button type="button" class="isl-tab" aria-selected={opt === o.id} onClick={() => setOpt(o.id)}>{o.label}</button>)}
      </div>
      <div class="isl-tabs" role="group" aria-label="Learning rate">
        {LRS.map((v) => <button type="button" class="isl-tab" aria-selected={lr === v} onClick={() => setLr(v)}>lr {v}</button>)}
      </div>
      <div class="ck">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Training loss over 40 epochs with ${opt} at learning rate ${lr}: ends at ${num(last, 3)}`}>
          <YAxis min={0} max={ymax} fmt={(v) => num(v, 1)} />
          {ticksFor(0, cur.length - 1, 5).map((t) => <text x={x(t)} y={H - PAD.b + 20} text-anchor="middle" class="cp-tick">{t}</text>)}
          <text x={W - PAD.r} y={H - PAD.b + 34} text-anchor="end" class="cp-tick">epoch →</text>
          {!(opt === "sgd" && lr === 0.01) && <polyline points={path(base)} class="ck-line dl-ghost" />}
          <polyline points={path(cur)} class="ck-line ck-stroke-c1" />
        </svg>
        <div class="ck-legend"><span class="ck-key"><span class="ck-sw ck-c1" />{OPTS.find((o) => o.id === opt)!.label}, lr {lr}</span><span class="ck-key"><span class="ck-sw ck-muted" />SGD, lr 0.01 (for comparison)</span></div>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Loss after 40 epochs" v={num(last, 3)} />
        <Tile k="vs SGD, lr 0.01" v={num(base[base.length - 1], 3)} />
      </div>
      <p class="isl-status">Same network (2 → 8 → 1), same data, same start; only the update rule changes. {lr === 0.001 ? "A tiny learning rate barely moves the weights." : lr === 1 && opt !== "sgd" ? "Momentum and Adam already take big steps; with lr 1 they overshoot and the curve wobbles." : opt === "adam" ? "Adam adapts the step for each weight, so it's fast even when you don't tune lr carefully." : "Try Adam at the same learning rate."}</p>
    </div>
  );
}

type Phase = "start" | "forward" | "backward" | "updated";
const bpNet = (): Net => ({ sizes: [2, 2, 1], act: "sigmoid", W: [BP.W1.map((r) => [...r]), BP.W2.map((r) => [...r])], b: [[...BP.b1], [...BP.b2]] });
/** Backpropagation: step a 2-2-1 network through forward, backward and update, as many times as you like. */
export function BackpropLab() {
  const [net, setNet] = useState<Net>(bpNet);
  const [phase, setPhase] = useState<Phase>("start");
  const [steps, setSteps] = useState(0);
  const f = forward(net, BP.x), g = backward(net, BP.x, BP.y), loss = logLoss(net, [BP.x], [BP.y]);
  const showF = phase !== "start", showB = phase === "backward";
  const next = () => {
    if (phase === "start" || phase === "updated") setPhase("forward");
    else if (phase === "forward") setPhase("backward");
    else { setNet({ ...net, W: net.W.map((Wl, l) => Wl.map((row, i) => row.map((w, j) => w - BP.lr * g.gW[l][i][j]))) }); setPhase("updated"); setSteps(steps + 1); }
  };
  const label = phase === "forward" ? "2. Backward pass" : phase === "backward" ? "3. Update weights" : "1. Forward pass";
  const nodes = { x: [[70, 70], [70, 190]], h: [[280, 70], [280, 190]], o: [[490, 130]] };
  const edges = [
    ...[0, 1].flatMap((i) => [0, 1].map((j) => ({ from: nodes.x[j], to: nodes.h[i], w: net.W[0][i][j], g: g.gW[0][i][j], name: `x${j + 1} → h${i + 1}` }))),
    ...[0, 1].map((j) => ({ from: nodes.h[j], to: nodes.o[0], w: net.W[1][0][j], g: g.gW[1][0][j], name: `h${j + 1} → out` })),
  ];
  return (
    <div class="pg">
      <div class="row">
        <button type="button" class="btn small" onClick={next}>{label}</button>
        <button type="button" class="btn ghost small" onClick={() => { setNet(bpNet()); setPhase("start"); setSteps(0); }} disabled={steps === 0 && phase === "start"}>Reset</button>
      </div>
      <div class="ck">
        <svg viewBox="0 0 560 260" role="img" aria-label={`A network with inputs 1 and 2, two hidden neurons and one output. ${showF ? `Output ${num(f.a[2][0], 3)}, loss ${num(loss, 3)}.` : ""}`}>
          {edges.map((e) => <line x1={e.from[0]} y1={e.from[1]} x2={e.to[0]} y2={e.to[1]} class={`dl-edge ${e.w >= 0 ? "dl-pos" : "dl-neg"}`} style={`stroke-width:${1 + Math.min(6, Math.abs(e.w) * 3)}`} />)}
          {[["x", nodes.x, BP.x], ["h", nodes.h, f.a[1]], ["o", nodes.o, f.a[2]]].map(([k, list, vals]) => (list as number[][]).map((p, i) => (
            <g class="dl-node">
              <circle cx={p[0]} cy={p[1]} r="30" />
              <text x={p[0]} y={p[1] - 4} text-anchor="middle" class="dl-node-name">{k === "x" ? `x${i + 1}` : k === "h" ? `h${i + 1}` : "out"}</text>
              <text x={p[0]} y={p[1] + 14} text-anchor="middle">{k === "x" || showF ? num((vals as number[])[i], 3) : "?"}</text>
            </g>
          )))}
        </svg>
      </div>
      <div class="dl-scroll">
        <table class="mw-table">
          <thead><tr><th scope="col">weight</th><th scope="col">value</th><th scope="col">gradient</th></tr></thead>
          <tbody>{edges.map((e) => <tr><th scope="row">{e.name}</th><td>{num(e.w, 3)}</td><td>{showB ? num(e.g, 4) : "–"}</td></tr>)}</tbody>
        </table>
      </div>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Output" v={showF ? num(f.a[2][0], 3) : "?"} s="target: 1" />
        <Tile k="Loss" v={showF ? num(loss, 3) : "?"} s="−log(output)" />
        <Tile k="Training steps" v={String(steps)} />
      </div>
      <p class="isl-status">{phase === "start" ? "Inputs x = (1, 2). The right answer is 1. Run the forward pass." : phase === "forward" ? "Forward pass done: each neuron is sigmoid(weighted sum). The loss says how wrong the output is. Now go backward." : phase === "backward" ? "Each gradient says how the loss changes if that weight grows. Negative: increasing the weight lowers the loss." : `Weights moved by −0.5 × gradient (green edges: positive weights, red: negative). Run forward again: the loss is lower.`}</p>
    </div>
  );
}
