/**
 * Small, exact ML algorithms for the Machine learning widgets: least squares, logistic regression,
 * decision trees, random forests, k-means, polynomial fits, splits and metrics. They are kept simple
 * and tested (tests/unit/ml-track-facts.test.ts), several against scikit-learn.
 */
import { rng } from "./statdata";

export type Row = number[];
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

// ---------- splitting ----------
/** Shuffle 0..n-1 with a seeded generator (Fisher–Yates). */
export function shuffled(n: number, seed: number) {
  const r = rng(seed), idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}
/** Train/test index split: the first (1 − testShare) of a seeded shuffle is train. */
export function split(n: number, testShare: number, seed = 1) {
  const idx = shuffled(n, seed), cut = Math.round(n * (1 - testShare));
  return { train: idx.slice(0, cut), test: idx.slice(cut) };
}
/** k folds of a seeded shuffle; fold i is the test part of round i. */
export function kfold(n: number, k: number, seed = 1) {
  const idx = shuffled(n, seed);
  return Array.from({ length: k }, (_, f) => {
    const test = idx.filter((_, i) => i % k === f);
    return { train: idx.filter((_, i) => i % k !== f), test };
  });
}
export const pick = <T,>(v: T[], idx: number[]) => idx.map((i) => v[i]);

// ---------- linear regression (least squares) ----------
/** Solve A x = b by Gaussian elimination with partial pivoting. */
function solve(A: number[][], b: number[]) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c || M[c][c] === 0) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}
/** Fit y ≈ b0 + b·x (with a tiny ridge for stability). Returns [intercept, ...coefs]. */
export function linreg(X: Row[], y: number[], ridge = 1e-9) {
  const Z = X.map((x) => [1, ...x]), p = Z[0].length;
  const A = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => Z.reduce((s, z) => s + z[i] * z[j], 0) + (i === j && i > 0 ? ridge : 0)));
  const b = Array.from({ length: p }, (_, i) => Z.reduce((s, z, k) => s + z[i] * y[k], 0));
  return solve(A, b);
}
export const predictLin = (w: number[], x: Row) => w[0] + x.reduce((s, v, i) => s + v * w[i + 1], 0);
export const mse = (y: number[], p: number[]) => mean(y.map((v, i) => (v - p[i]) ** 2));
export function r2(y: number[], p: number[]) {
  const m = mean(y);
  return 1 - y.reduce((s, v, i) => s + (v - p[i]) ** 2, 0) / y.reduce((s, v) => s + (v - m) ** 2, 0);
}

// ---------- logistic regression ----------
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
/** Standardize columns with the train set's mean and std. */
export function scaler(X: Row[]) {
  const p = X[0].length;
  const mu = Array.from({ length: p }, (_, j) => mean(X.map((x) => x[j])));
  const sd = Array.from({ length: p }, (_, j) => Math.sqrt(mean(X.map((x) => (x[j] - mu[j]) ** 2))) || 1);
  return (x: Row) => x.map((v, j) => (v - mu[j]) / sd[j]);
}
/** Logistic regression by gradient descent on standardized features (L2 penalty like sklearn's C=1). */
export function logistic(X: Row[], y: number[], steps = 3000, lr = 0.5) {
  const sc = scaler(X), Z = X.map(sc), n = Z.length, p = Z[0].length;
  let w = Array(p + 1).fill(0);
  for (let s = 0; s < steps; s++) {
    const g = Array(p + 1).fill(0);
    Z.forEach((z, i) => {
      const e = sigmoid(w[0] + z.reduce((a, v, j) => a + v * w[j + 1], 0)) - y[i];
      g[0] += e; z.forEach((v, j) => (g[j + 1] += e * v));
    });
    w = w.map((wi, j) => wi - lr * (g[j] / n + (j > 0 ? wi / n : 0)));
  }
  return { w, proba: (x: Row) => { const z = sc(x); return sigmoid(w[0] + z.reduce((a, v, j) => a + v * w[j + 1], 0)); } };
}

// ---------- decision trees and forests ----------
export type Tree = { leaf: true; p: number; n: number } | { leaf: false; f: number; t: number; left: Tree; right: Tree; n: number; p: number };
const gini = (pos: number, n: number) => (n ? 1 - (pos / n) ** 2 - (1 - pos / n) ** 2 : 0);
/** Best single split of rows by Gini impurity (optionally only some features). */
export function bestSplit(X: Row[], y: number[], idx: number[], features: number[]) {
  let best: { f: number; t: number; score: number } | null = null;
  for (const f of features) {
    const vals = [...new Set(idx.map((i) => X[i][f]))].sort((a, b) => a - b);
    for (let k = 1; k < vals.length; k++) {
      const t = (vals[k - 1] + vals[k]) / 2;
      let ln = 0, lp = 0, rn = 0, rp = 0;
      for (const i of idx) (X[i][f] <= t ? (ln++, (lp += y[i])) : (rn++, (rp += y[i])));
      const score = (ln * gini(lp, ln) + rn * gini(rp, rn)) / idx.length;
      if (!best || score < best.score - 1e-12) best = { f, t, score };
    }
  }
  return best;
}
export function growTree(X: Row[], y: number[], idx: number[], depth: number, opts: { minLeaf?: number; features?: () => number[] } = {}): Tree {
  const n = idx.length, pos = idx.reduce((s, i) => s + y[i], 0);
  const minLeaf = opts.minLeaf ?? 1;
  if (depth === 0 || pos === 0 || pos === n || n < 2 * minLeaf) return { leaf: true, p: pos / n, n };
  const s = bestSplit(X, y, idx, opts.features ? opts.features() : X[0].map((_, j) => j));
  if (!s) return { leaf: true, p: pos / n, n };
  const L = idx.filter((i) => X[i][s.f] <= s.t), R = idx.filter((i) => X[i][s.f] > s.t);
  if (L.length < minLeaf || R.length < minLeaf) return { leaf: true, p: pos / n, n };
  return { leaf: false, f: s.f, t: s.t, n, p: pos / n, left: growTree(X, y, L, depth - 1, opts), right: growTree(X, y, R, depth - 1, opts) };
}
export const predictTree = (t: Tree, x: Row): number => (t.leaf ? t.p : predictTree(x[t.f] <= t.t ? t.left : t.right, x));
/** A random forest: bootstrap samples + a random subset of features at each split. */
export function forest(X: Row[], y: number[], idx: number[], nTrees: number, depth: number, seed = 1) {
  const r = rng(seed), p = X[0].length, m = Math.max(1, Math.round(Math.sqrt(p)));
  const features = () => { const all = X[0].map((_, j) => j); for (let i = p - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } return all.slice(0, m); };
  return Array.from({ length: nTrees }, () => growTree(X, y, idx.map(() => idx[Math.floor(r() * idx.length)]), depth, { features }));
}
export const predictForest = (trees: Tree[], x: Row) => mean(trees.map((t) => predictTree(t, x)));

// ---------- metrics ----------
export function confusion(y: number[], p: number[], threshold = 0.5) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  y.forEach((v, i) => { const hat = p[i] >= threshold ? 1 : 0; if (hat && v) tp++; else if (hat) fp++; else if (v) fn++; else tn++; });
  const precision = tp + fp ? tp / (tp + fp) : 0, recall = tp + fn ? tp / (tp + fn) : 0;
  return { tp, fp, tn, fn, accuracy: (tp + tn) / y.length, precision, recall, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0 };
}
export const accuracy = (y: number[], p: number[]) => confusion(y, p).accuracy;

// ---------- k-means ----------
export type Pt = [number, number];
export const nearest = (p: Pt, centers: Pt[]) => centers.reduce((b, c, i) => ((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 < (p[0] - centers[b][0]) ** 2 + (p[1] - centers[b][1]) ** 2 ? i : b), 0);
export const assign = (pts: Pt[], centers: Pt[]) => pts.map((p) => nearest(p, centers));
export function moveCenters(pts: Pt[], labels: number[], centers: Pt[]): Pt[] {
  return centers.map((c, k) => {
    const mine = pts.filter((_, i) => labels[i] === k);
    return mine.length ? [mean(mine.map((p) => p[0])), mean(mine.map((p) => p[1]))] : c;
  });
}
export const inertia = (pts: Pt[], labels: number[], centers: Pt[]) => pts.reduce((s, p, i) => s + (p[0] - centers[labels[i]][0]) ** 2 + (p[1] - centers[labels[i]][1]) ** 2, 0);
/** Run k-means to convergence from k seeded starting points (chosen among the data). */
export function kmeans(pts: Pt[], k: number, seed = 1, maxIter = 50) {
  let centers: Pt[] = shuffled(pts.length, seed).slice(0, k).map((i) => [...pts[i]] as Pt);
  let labels = assign(pts, centers);
  for (let it = 0; it < maxIter; it++) {
    const next = moveCenters(pts, labels, centers);
    const nl = assign(pts, next);
    const done = nl.every((l, i) => l === labels[i]);
    centers = next; labels = nl;
    if (done) break;
  }
  return { centers, labels, inertia: inertia(pts, labels, centers) };
}

// ---------- polynomial fits (overfitting) ----------
/** Fit a polynomial of the given degree to (x, y); x should be roughly in [-1, 1]. */
export function polyfit(xs: number[], ys: number[], degree: number) {
  return linreg(xs.map((x) => Array.from({ length: degree }, (_, d) => x ** (d + 1))), ys, 1e-10);
}
export const polyval = (w: number[], x: number) => w.reduce((s, c, d) => s + c * x ** d, 0);
