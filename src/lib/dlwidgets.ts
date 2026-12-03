/** Pure computations behind the Deep learning widgets (kept out of the components so tests can check them). */
import { ICED } from "./dldata";
import { accuracyOf, attention, embeddings2d, ICED_X, initNet, logLoss, type Net, type Optimizer, paramCount, predict, QK, SENTENCE, sigmoid, softmax, TASTE_Y, TASTE_Z, train } from "./dllab";
import { rng } from "./statdata";

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const sd = (v: number[]) => { const m = mean(v); return Math.sqrt(mean(v.map((x) => (x - m) ** 2))); };
/** Means and standard deviations of temperature and sun hours, to draw the neuron's line in real units. */
export const ICED_STATS = [0, 1].map((j) => ({ mu: mean(ICED_X.map((x) => x[j])), sd: sd(ICED_X.map((x) => x[j])) }));
const zIced = (x: number[]) => x.map((v, j) => (v - ICED_STATS[j].mu) / ICED_STATS[j].sd);

/** The weights the lesson's NumPy neuron learns (neuron.main); a test checks them against the output. */
export const TRAINED = { wTemp: 3.9, wSun: 1.47, bias: -0.43 };

/** Accuracy and log loss of one neuron (weights on standardized temperature and sun) on all 200 customers. */
export function neuronScore(wTemp: number, wSun: number, bias: number) {
  let right = 0, loss = 0;
  ICED.forEach((d) => {
    const [t, s] = zIced([d.temp_c, d.sun_hours]);
    const p = sigmoid(wTemp * t + wSun * s + bias);
    if ((p >= 0.5 ? 1 : 0) === d.iced) right++;
    loss -= Math.log(d.iced ? Math.max(p, 1e-12) : Math.max(1 - p, 1e-12));
  });
  return { acc: right / ICED.length, loss: loss / ICED.length };
}
/** The neuron's 50% line w·x + b = 0 in real units (temperature, sun hours), clipped to a box; null if it misses. */
export function neuronLine(wTemp: number, wSun: number, bias: number, box: { x0: number; x1: number; y0: number; y1: number }) {
  const [T, S] = ICED_STATS;
  const a = wTemp / T.sd, b = wSun / S.sd, c = bias - (wTemp * T.mu) / T.sd - (wSun * S.mu) / S.sd; // a·temp + b·sun + c = 0
  const pts: [number, number][] = [];
  if (Math.abs(b) > 1e-9) for (const x of [box.x0, box.x1]) { const y = -(a * x + c) / b; if (y >= box.y0 && y <= box.y1) pts.push([x, y]); }
  if (Math.abs(a) > 1e-9) for (const y of [box.y0, box.y1]) { const x = -(b * y + c) / a; if (x >= box.x0 && x <= box.x1) pts.push([x, y]); }
  return pts.length >= 2 ? [pts[0], pts[pts.length - 1]] : null;
}

const memo = <K, V>(f: (k: K) => V) => { const m = new Map<string, V>(); return (k: K) => { const key = JSON.stringify(k); if (!m.has(key)) m.set(key, f(k)); return m.get(key)!; }; };

/** Taste data: a 2-h-1 network trained in the browser (Adam, full batch), and its decision region on a grid. */
export const GRID = 28;
export const layersNet = memo((hidden: number) => {
  const { net } = train(initNet([2, hidden, 1], "tanh", 3), TASTE_Z, TASTE_Y, { epochs: 400, lr: 0.05, optimizer: "adam", seed: 1 });
  const grid = Array.from({ length: GRID }, (_, i) => Array.from({ length: GRID }, (_, j) => predict(net, [((j + 0.5) / GRID * 10 - 5) / 3, ((1 - (i + 0.5) / GRID) * 10 - 5) / 3])));
  return { net, grid, acc: accuracyOf(net, TASTE_Z, TASTE_Y), weights: paramCount([2, hidden, 1]) };
});

/** Optimizer × learning rate: 2-8-1 tanh network on the taste data, mini-batches of 32, 40 epochs. */
export const optimizerRun = memo(([opt, lr]: [Optimizer, number]) => train(initNet([2, 8, 1], "tanh", 2), TASTE_Z, TASTE_Y, { epochs: 40, lr, batch: 32, optimizer: opt, seed: 4 }).history.train);

/** Training loop: 225 training / 75 validation tastings, mini-batches of 16, 200 epochs. */
export const LOOP_EPOCHS = 200;
export const loopSplit = (() => {
  const r = rng(9), idx = TASTE_Z.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  const tr = idx.slice(0, 225), va = idx.slice(225);
  return { X: tr.map((i) => TASTE_Z[i]), y: tr.map((i) => TASTE_Y[i]), vX: va.map((i) => TASTE_Z[i]), vy: va.map((i) => TASTE_Y[i]) };
})();
export const loopRun = memo((lr: number) => {
  const { X, y, vX, vy } = loopSplit;
  const { history } = train(initNet([2, 8, 1], "tanh", 5), X, y, { epochs: LOOP_EPOCHS, lr, batch: 16, valX: vX, valY: vy });
  let best = 0;
  history.val.forEach((v, e) => { if (v < history.val[best]) best = e; });
  return { ...history, best };
});
/** The epoch where early stopping with this patience would stop: no new best validation loss for `patience` epochs. */
export function earlyStop(val: number[], patience: number) {
  let best = 0;
  for (let e = 1; e < val.length; e++) { if (val[e] < val[best] - 1e-6) best = e; else if (e - best >= patience) return { stop: e, best }; }
  return { stop: val.length - 1, best };
}

/** Item embeddings for the map, with items that sit (almost) on top of each other grouped for labeling. */
export const EMB = embeddings2d();
export function embeddingGroups(tol = 0.25) {
  const groups: { at: number[]; names: string[] }[] = [];
  for (const e of EMB) {
    const g = groups.find((g) => Math.hypot(g.at[0] - e.v[0], g.at[1] - e.v[1]) < tol);
    if (g) g.names.push(e.name); else groups.push({ at: e.v, names: [e.name] });
  }
  return groups;
}

/** Attention weights for one word, optionally scaled by √d and with a causal mask (only itself and earlier words). */
export function attentionRow(word: string, scale = true, causal = false) {
  if (!causal) return attention(word, scale);
  const pos = SENTENCE.indexOf(word), q = QK[word].q;
  const seen = SENTENCE.slice(0, pos + 1).map((w) => QK[w].k.reduce((s, k, i) => s + k * q[i], 0) / (scale ? Math.sqrt(q.length) : 1));
  return [...softmax(seen), ...SENTENCE.slice(pos + 1).map(() => 0)];
}
export type { Net };
export { logLoss };
