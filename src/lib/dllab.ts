/**
 * Small, exact deep-learning building blocks for the Deep learning widgets and animations: activations,
 * a fully connected network with backpropagation and three optimizers, a worked 2-2-1 example, convolution,
 * pooling, co-occurrence embeddings and self-attention. Checked by tests/unit/dl-track-facts.test.ts.
 */
import { rng, gauss } from "./statdata";
import { BASKETS, ICED, ITEMS, TASTE } from "./dldata";

// ---------- activations ----------
export type Act = "relu" | "sigmoid" | "tanh" | "identity";
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export const ACTS: Record<Act, { f: (z: number) => number; d: (z: number) => number; label: string }> = {
  relu: { f: (z) => Math.max(0, z), d: (z) => (z > 0 ? 1 : 0), label: "ReLU" },
  sigmoid: { f: sigmoid, d: (z) => sigmoid(z) * (1 - sigmoid(z)), label: "sigmoid" },
  tanh: { f: Math.tanh, d: (z) => 1 - Math.tanh(z) ** 2, label: "tanh" },
  identity: { f: (z) => z, d: () => 1, label: "none (linear)" },
};

// ---------- data helpers ----------
export type Row = number[];
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const sd = (v: number[]) => { const m = mean(v); return Math.sqrt(mean(v.map((x) => (x - m) ** 2))); };
/** Standardize columns (mean 0, std 1) using the given rows' statistics. */
export function standardizer(X: Row[]) {
  const p = X[0].length, mu = Array.from({ length: p }, (_, j) => mean(X.map((x) => x[j]))), s = Array.from({ length: p }, (_, j) => sd(X.map((x) => x[j])) || 1);
  return (x: Row) => x.map((v, j) => (v - mu[j]) / s[j]);
}
export const ICED_X = ICED.map((d) => [d.temp_c, d.sun_hours]), ICED_Y = ICED.map((d) => d.iced);
export const TASTE_X = TASTE.map((d) => [d.strength, d.sweetness]), TASTE_Y = TASTE.map((d) => d.liked);
/** Recipes are on a 0–10 scale; centering them on 5 and dividing by 3 keeps the inputs near −1.7…1.7. */
export const tasteScale = (x: Row) => [(x[0] - 5) / 3, (x[1] - 5) / 3];
export const TASTE_Z = TASTE_X.map(tasteScale);

// ---------- a fully connected network (binary classifier: sigmoid output, log loss) ----------
export interface Net { sizes: number[]; act: Act; W: number[][][]; b: number[][] }
/** He/Xavier-style random start from a seeded generator. */
export function initNet(sizes: number[], act: Act = "tanh", seed = 1): Net {
  const r = rng(seed);
  const W = sizes.slice(1).map((n, l) => Array.from({ length: n }, () => Array.from({ length: sizes[l] }, () => gauss(r) * Math.sqrt(1 / sizes[l]))));
  return { sizes, act, W, b: sizes.slice(1).map((n) => Array(n).fill(0)) };
}
/** Forward pass: returns pre-activations z and activations a for every layer (a[0] = input). */
export function forward(net: Net, x: Row) {
  const a: number[][] = [x], z: number[][] = [];
  net.W.forEach((W, l) => {
    const zl = W.map((row, i) => row.reduce((s, w, j) => s + w * a[l][j], net.b[l][i]));
    z.push(zl);
    a.push(l === net.W.length - 1 ? zl.map(sigmoid) : zl.map(ACTS[net.act].f));
  });
  return { z, a };
}
export const predict = (net: Net, x: Row) => forward(net, x).a[net.W.length][0];
const eps = 1e-12;
export const logLoss = (net: Net, X: Row[], y: number[]) => mean(X.map((x, i) => { const p = predict(net, x); return -(y[i] * Math.log(p + eps) + (1 - y[i]) * Math.log(1 - p + eps)); }));
export const accuracyOf = (net: Net, X: Row[], y: number[]) => mean(X.map((x, i) => ((predict(net, x) >= 0.5 ? 1 : 0) === y[i] ? 1 : 0)));
/** Backpropagation for one example: gradients of the log loss for every weight and bias. */
export function backward(net: Net, x: Row, y: number) {
  const { z, a } = forward(net, x), L = net.W.length;
  const gW = net.W.map((W) => W.map((row) => row.map(() => 0))), gb = net.b.map((b) => b.map(() => 0));
  let delta = [a[L][0] - y]; // sigmoid + log loss: dLoss/dz at the output
  for (let l = L - 1; l >= 0; l--) {
    delta.forEach((d, i) => { gb[l][i] = d; a[l].forEach((v, j) => (gW[l][i][j] = d * v)); });
    if (l > 0) delta = a[l].map((_, j) => delta.reduce((s, d, i) => s + d * net.W[l][i][j], 0) * ACTS[net.act].d(z[l - 1][j]));
  }
  return { gW, gb };
}

export type Optimizer = "sgd" | "momentum" | "adam";
export interface TrainOpts { epochs: number; lr: number; batch?: number; optimizer?: Optimizer; seed?: number; valX?: Row[]; valY?: number[] }
/** Mini-batch training. Returns the trained net and the loss after every epoch (train, and validation if given). */
export function train(start: Net, X: Row[], y: number[], o: TrainOpts) {
  const net: Net = JSON.parse(JSON.stringify(start));
  const r = rng(o.seed ?? 7), batch = o.batch ?? X.length, opt = o.optimizer ?? "sgd";
  const zero = () => ({ W: net.W.map((W) => W.map((row) => row.map(() => 0))), b: net.b.map((b) => b.map(() => 0)) });
  const m1 = zero(), m2 = zero();
  let t = 0;
  const history = { train: [logLoss(net, X, y)], val: o.valX ? [logLoss(net, o.valX, o.valY!)] : [] as number[] };
  const idx = X.map((_, i) => i);
  for (let e = 0; e < o.epochs; e++) {
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (let s = 0; s < idx.length; s += batch) {
      const part = idx.slice(s, s + batch), g = zero();
      for (const i of part) {
        const { gW, gb } = backward(net, X[i], y[i]);
        gW.forEach((W, l) => W.forEach((row, a) => row.forEach((v, c) => (g.W[l][a][c] += v / part.length))));
        gb.forEach((b, l) => b.forEach((v, a) => (g.b[l][a] += v / part.length)));
      }
      t++;
      const step = (p: number[], gr: number[], v1: number[], v2: number[]) => p.forEach((_, k) => {
        if (opt === "sgd") p[k] -= o.lr * gr[k];
        else if (opt === "momentum") { v1[k] = 0.9 * v1[k] + gr[k]; p[k] -= o.lr * v1[k]; }
        else {
          v1[k] = 0.9 * v1[k] + 0.1 * gr[k]; v2[k] = 0.999 * v2[k] + 0.001 * gr[k] ** 2;
          p[k] -= (o.lr * (v1[k] / (1 - 0.9 ** t))) / (Math.sqrt(v2[k] / (1 - 0.999 ** t)) + 1e-8);
        }
      });
      net.W.forEach((W, l) => W.forEach((row, a) => step(row, g.W[l][a], m1.W[l][a], m2.W[l][a])));
      net.b.forEach((b, l) => step(b, g.b[l], m1.b[l], m2.b[l]));
    }
    history.train.push(logLoss(net, X, y));
    if (o.valX) history.val.push(logLoss(net, o.valX, o.valY!));
  }
  return { net, history };
}
export const paramCount = (sizes: number[]) => sizes.slice(1).reduce((s, n, l) => s + n * sizes[l] + n, 0);

// ---------- a worked 2-2-1 example for backpropagation ----------
/** No biases (all 0), to keep the worked example short. */
export const BP = { x: [1, 2], W1: [[0.5, -0.3], [0.2, 0.8]], b1: [0, 0], W2: [[1, -1]], b2: [0], y: 1, lr: 0.5 };
export function backpropExample() {
  const net: Net = { sizes: [2, 2, 1], act: "sigmoid", W: [BP.W1.map((r) => [...r]), BP.W2.map((r) => [...r])], b: [[...BP.b1], [...BP.b2]] };
  const f = forward(net, BP.x), loss = logLoss(net, [BP.x], [BP.y]);
  const g = backward(net, BP.x, BP.y);
  const after: Net = { ...net, W: net.W.map((W, l) => W.map((row, i) => row.map((w, j) => w - BP.lr * g.gW[l][i][j]))) }; // biases stay 0 in this small example
  return { net, h: f.a[1], zh: f.z[0], zo: f.z[1][0], p: f.a[2][0], loss, g, after, lossAfter: logLoss(after, [BP.x], [BP.y]) };
}

// ---------- convolution and pooling ----------
export const KERNELS = {
  vertical: { label: "vertical edges", k: [[1, 0, -1], [1, 0, -1], [1, 0, -1]] },
  horizontal: { label: "horizontal edges", k: [[1, 1, 1], [0, 0, 0], [-1, -1, -1]] },
  blur: { label: "blur (average)", k: [[1, 1, 1], [1, 1, 1], [1, 1, 1]].map((r) => r.map((v) => v / 9)) },
} as const;
export type KernelId = keyof typeof KERNELS;
/** "Valid" 2-D convolution as deep-learning libraries compute it (cross-correlation, no kernel flip). */
export function conv2d(img: number[][], k: readonly (readonly number[])[]) {
  const n = img.length - k.length + 1, m = img[0].length - k[0].length + 1;
  return Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => k.reduce((s, row, a) => s + row.reduce((t, w, b) => t + w * img[i + a][j + b], 0), 0)));
}
export function maxPool(img: number[][], size = 2) {
  return Array.from({ length: Math.floor(img.length / size) }, (_, i) => Array.from({ length: Math.floor(img[0].length / size) }, (_, j) => Math.max(...Array.from({ length: size * size }, (_, k) => img[i * size + Math.floor(k / size)][j * size + (k % size)]))));
}

// ---------- embeddings from baskets (co-occurrence + SVD) ----------
/** Counts of how often two items are in the same basket (diagonal 0). */
export function cooccurrence() {
  const C = ITEMS.map(() => ITEMS.map(() => 0));
  const byBasket = new Map<number, number[]>();
  BASKETS.forEach((r) => byBasket.set(r.basket, [...(byBasket.get(r.basket) ?? []), ITEMS.indexOf(r.item)]));
  for (const items of byBasket.values()) for (const a of items) for (const b of items) if (a !== b) C[a][b]++;
  return C;
}
/** Top eigenvectors of a symmetric matrix by power iteration with deflation (largest |eigenvalue| first). */
function topEigen(A: number[][], k: number) {
  const n = A.length, M = A.map((r) => [...r]), out: { value: number; vector: number[] }[] = [];
  for (let e = 0; e < k; e++) {
    let v = Array.from({ length: n }, (_, i) => 1 + i / n), value = 0;
    for (let it = 0; it < 2000; it++) {
      const w = M.map((row) => row.reduce((s, x, j) => s + x * v[j], 0));
      const len = Math.hypot(...w);
      value = w.reduce((s, x, i) => s + x * v[i], 0);
      v = w.map((x) => x / len);
    }
    out.push({ value, vector: v });
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) M[i][j] -= value * v[i] * v[j];
  }
  return out;
}
/** Positive pointwise mutual information: how much more often two items share a basket than chance predicts. */
export function ppmi() {
  const C = cooccurrence(), total = C.flat().reduce((a, b) => a + b, 0), row = C.map((r) => r.reduce((a, b) => a + b, 0));
  return C.map((r, i) => r.map((c, j) => (c ? Math.max(0, Math.log((c * total) / (row[i] * row[j]))) : 0)));
}
/**
 * 2-D item embeddings: each item's PPMI row, centered, reduced to its top two principal components
 * (the same as the SVD of the centered matrix: U × S). Directions can come out rotated or flipped;
 * distances and similarities between items don't change.
 */
export function embeddings2d() {
  const P = ppmi(), n = P.length;
  const colMean = P[0].map((_, j) => mean(P.map((r) => r[j])));
  const Xc = P.map((r) => r.map((v, j) => v - colMean[j]));
  const G = Xc.map((a) => Xc.map((b) => a.reduce((s, v, j) => s + v * b[j], 0)));
  const [e1, e2] = topEigen(G, 2);
  return ITEMS.slice(0, n).map((name, i) => ({ name, v: [e1.vector[i] * Math.sqrt(e1.value), e2.vector[i] * Math.sqrt(e2.value)] }));
}
export const cosine = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b));
export function nearestItems(name: string, k = 3) {
  const E = embeddings2d(), me = E.find((e) => e.name === name)!;
  return E.filter((e) => e.name !== name).map((e) => ({ name: e.name, sim: cosine(me.v, e.v) })).sort((a, b) => b.sim - a.sim).slice(0, k);
}

// ---------- self-attention on a toy sentence ----------
export const SENTENCE = ["Maya", "ordered", "a", "latte", "but", "it", "was", "cold"];
/**
 * Hand-chosen query and key vectors (3 numbers each) so the attention weights are easy to read. In a real
 * transformer they come from learned weight matrices. Dimensions: [is a thing, refers back, describes].
 */
export const QK: Record<string, { q: number[]; k: number[] }> = {
  Maya: { q: [1, 0, 0], k: [1.5, 0, 0] },
  ordered: { q: [2, 0, 0], k: [0.5, 0, 0] },
  a: { q: [1, 0, 0], k: [0, 0, 0] },
  latte: { q: [0, 0, 1], k: [2, 1, 0] },
  but: { q: [0, 0, 0], k: [0, 0, 0] },
  it: { q: [1, 2, 0], k: [0, 0.5, 0] },
  was: { q: [0, 1, 1], k: [0, 0, 0] },
  cold: { q: [1, 1, 0], k: [0, 0, 1] },
};
export function softmax(v: number[]) { const m = Math.max(...v), e = v.map((x) => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); }
/** Attention weights of one word over the whole sentence: softmax(q · k / √d). */
export function attention(word: string, scale = true) {
  const q = QK[word].q, d = q.length;
  return softmax(SENTENCE.map((w) => QK[w].k.reduce((s, k, i) => s + k * q[i], 0) / (scale ? Math.sqrt(d) : 1)));
}
