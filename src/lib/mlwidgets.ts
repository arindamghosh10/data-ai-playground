/**
 * Pure computations behind the Machine learning widgets (kept out of the components so tests can check
 * them). Everything is deterministic: seeded splits, exact least squares, fixed-step gradient descent.
 */
import { LONDON_DAYS } from "./statdata";
import { MEMBERS, MEMBER_FEATURES, STORE_DAYS } from "./mldata";
import { confusion, forest, growTree, kfold, linreg, logistic, pick, polyfit, polyval, predictForest, predictLin, predictTree, r2, scaler, shuffled, split, type Pt, type Tree } from "./mllab";

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const sd = (v: number[]) => { const m = mean(v); return Math.sqrt(mean(v.map((x) => (x - m) ** 2))); };

export const MX = MEMBERS.map((m) => MEMBER_FEATURES.map((f) => m[f]));
export const MY = MEMBERS.map((m) => m.churned);
/** The fixed split used by the widgets: 25% test, seed 1. */
export const MSPLIT = split(MEMBERS.length, 0.25, 1);

// ---------- What is ML? ----------
export type MLKind = "regression" | "classification" | "clustering" | "rules";
export const KIND_LABELS: Record<MLKind, string> = { regression: "ML: predict a number", classification: "ML: predict a category", clustering: "ML: find groups", rules: "No ML needed" };
export const SCENARIOS: { text: string; kind: MLKind; why: string }[] = [
  { text: "Forecast how many cups the Tokyo store will sell tomorrow.", kind: "regression", why: "The answer is a number (cups), learned from past days: regression." },
  { text: "Flag which members are likely to cancel next month.", kind: "classification", why: "The answer is a category (churn or stay), learned from past members: classification." },
  { text: "Split customers into groups with similar habits, with no labels given.", kind: "clustering", why: "No right answers to learn from; the model finds the groups itself: clustering." },
  { text: "Add 8% sales tax to every order.", kind: "rules", why: "The rule is known exactly. A one-line formula beats any model." },
  { text: "Decide whether a review says the coffee was good or bad.", kind: "classification", why: "Two categories (positive or negative), learned from labeled reviews: classification." },
  { text: "Give a free drink on a member's 10th visit.", kind: "rules", why: "A simple, fixed business rule. Nothing to learn from data." },
];

// ---------- Linear regression: fit a line by hand ----------
export const LXS = LONDON_DAYS.map((d) => d.temp_c);
export const LYS = LONDON_DAYS.map((d) => d.iced_drinks);
export const LINE_BEST = linreg(LXS.map((x) => [x]), LYS); // [intercept, slope]
export const lineMse = (b0: number, b1: number) => mean(LXS.map((x, i) => (b0 + b1 * x - LYS[i]) ** 2));

// ---------- Logistic regression: a churn model on three features ----------
export const LOGI_FEATURES = ["visits", "days_since_visit", "app_user"] as const;
const LX = MEMBERS.map((m) => LOGI_FEATURES.map((f) => m[f]));
export const LOGI = logistic(LX, MY);
/** Score (before the sigmoid) and probability for a member. */
export function churnScore(visits: number, days: number, app: number) {
  const p = LOGI.proba([visits, days, app]);
  return { p, z: Math.log(p / (1 - p)) };
}

// ---------- Decision trees by depth ----------
const TRAIN = MSPLIT.train, TEST = MSPLIT.test;
const acc = (pred: (x: number[]) => number, idx: number[]) => mean(idx.map((i) => ((pred(MX[i]) >= 0.5 ? 1 : 0) === MY[i] ? 1 : 0)));
export function treeAt(depth: number) {
  const t = growTree(MX, MY, TRAIN, depth);
  return { tree: t, train: acc((x) => predictTree(t, x), TRAIN), test: acc((x) => predictTree(t, x), TEST) };
}
/** Tree rules as indented lines (for a screen-reader-friendly list). */
export function treeLines(t: Tree, depth = 0, out: { depth: number; text: string; leaf: boolean; p: number; n: number }[] = []) {
  if (t.leaf) { out.push({ depth, text: t.p >= 0.5 ? "churns" : "stays", leaf: true, p: t.p, n: t.n }); return out; }
  const f = MEMBER_FEATURES[t.f];
  out.push({ depth, text: `${f} ≤ ${t.t}`, leaf: false, p: t.p, n: t.n });
  treeLines(t.left, depth + 1, out);
  out.push({ depth, text: `${f} > ${t.t}`, leaf: false, p: t.p, n: t.n });
  treeLines(t.right, depth + 1, out);
  return out;
}

// ---------- Random forest: accuracy as trees are added ----------
let forestCache: Tree[] | null = null;
export const FOREST_MAX = 50;
export const VOTER: number[] = [3, 9, 25, 0, 4]; // 3 visits, $9, away 25 days, no app, 4 months
export function forestTrees() { return (forestCache ??= forest(MX, MY, TRAIN, FOREST_MAX, 5, 1)); }
export function forestAt(n: number) {
  const trees = forestTrees().slice(0, n);
  return { test: acc((x) => predictForest(trees, x), TEST), votes: trees.map((t) => predictTree(t, VOTER)) };
}
export const singleDeepTree = () => treeAt(30).test;

// ---------- k-means on (visits, avg spend), standardized ----------
const rawPts: Pt[] = MEMBERS.map((m) => [m.visits, m.avg_spend]);
const mu = [mean(rawPts.map((p) => p[0])), mean(rawPts.map((p) => p[1]))], sg = [sd(rawPts.map((p) => p[0])), sd(rawPts.map((p) => p[1]))];
export const KM_RAW = rawPts;
export const KM_PTS: Pt[] = rawPts.map((p) => [(p[0] - mu[0]) / sg[0], (p[1] - mu[1]) / sg[1]]);
export const unscale = (p: Pt): Pt => [p[0] * sg[0] + mu[0], p[1] * sg[1] + mu[1]];
/** Starting centers: k members picked by a seeded shuffle (so "new start" gives a different run). */
export const kmStart = (k: number, seed: number): Pt[] => shuffled(KM_PTS.length, seed).slice(0, k).map((i) => [...KM_PTS[i]] as Pt);

// ---------- Overfitting: polynomial degree on 12 training days ----------
const quiet = STORE_DAYS.filter((d) => d.weekday < 5 && d.promo === 0 && d.rain_mm === 0);
const order = shuffled(quiet.length, 3);
export const POLY_TRAIN = order.slice(0, 12).map((i) => quiet[i]);
export const POLY_TEST = order.slice(12).map((i) => quiet[i]);
const sx = (t: number) => (t - 13) / 15; // temperatures roughly −2…28 °C → about −1…1
export function polyAt(degree: number) {
  const w = polyfit(POLY_TRAIN.map((d) => sx(d.temp_c)), POLY_TRAIN.map((d) => d.cups), degree);
  const f = (t: number) => polyval(w, sx(t));
  const mae = (days: typeof quiet) => mean(days.map((d) => Math.abs(f(d.temp_c) - d.cups)));
  return { f, train: mae(POLY_TRAIN), test: mae(POLY_TEST) };
}

// ---------- Train/test split ----------
export function splitAt(testShare: number, seed: number) {
  const s = split(MEMBERS.length, testShare, seed);
  const t = growTree(MX, MY, s.train, 30);
  const rate = (idx: number[]) => mean(idx.map((i) => MY[i]));
  return { nTrain: s.train.length, nTest: s.test.length, trainRate: rate(s.train), testRate: rate(s.test), train: acc((x) => predictTree(t, x), s.train), test: acc((x) => predictTree(t, x), s.test) };
}

// ---------- Cross-validation ----------
export function cvAt(k: number, depth: number) {
  const scores = kfold(MEMBERS.length, k, 1).map(({ train, test }) => { const t = growTree(MX, MY, train, depth); return acc((x) => predictTree(t, x), test); });
  return { scores, mean: mean(scores), sd: sd(scores) };
}

// ---------- Metrics: threshold on a logistic model's test probabilities ----------
let probCache: number[] | null = null;
export function testProbs() {
  if (!probCache) { const m = logistic(pick(MX, TRAIN), pick(MY, TRAIN)); probCache = TEST.map((i) => m.proba(MX[i])); }
  return probCache;
}
export const TEST_Y = TEST.map((i) => MY[i]);
export const metricsAt = (threshold: number) => confusion(TEST_Y, testProbs(), threshold);

// ---------- Feature engineering ----------
export const FEATURE_OPTIONS = [
  { id: "weekday", label: "weekday (0–6)", get: (d: (typeof STORE_DAYS)[number]) => d.weekday },
  { id: "weekend", label: "weekend (0/1)", get: (d: (typeof STORE_DAYS)[number]) => (d.weekday >= 5 ? 1 : 0) },
  { id: "temp", label: "temperature", get: (d: (typeof STORE_DAYS)[number]) => d.temp_c },
  { id: "temp2", label: "(temperature − 12)²", get: (d: (typeof STORE_DAYS)[number]) => (d.temp_c - 12) ** 2 },
  { id: "rain", label: "rain", get: (d: (typeof STORE_DAYS)[number]) => d.rain_mm },
  { id: "promo", label: "promotion", get: (d: (typeof STORE_DAYS)[number]) => d.promo },
] as const;
const DSPLIT = split(STORE_DAYS.length, 0.25, 1);
/** Test R² of a linear regression using the chosen features (0 features → predicts the train mean → R² ≤ 0). */
export function featureR2(ids: string[]) {
  const opts = FEATURE_OPTIONS.filter((o) => ids.includes(o.id));
  const row = (i: number) => opts.map((o) => o.get(STORE_DAYS[i]));
  const ytr = DSPLIT.train.map((i) => STORE_DAYS[i].cups), yte = DSPLIT.test.map((i) => STORE_DAYS[i].cups);
  if (!opts.length) { const m = mean(ytr); return r2(yte, yte.map(() => m)); }
  const w = linreg(DSPLIT.train.map(row), ytr);
  return r2(yte, DSPLIT.test.map((i) => predictLin(w, row(i))));
}

// ---------- Pipelines: put the steps in order ----------
export const PIPE_STEPS = [
  "Load the raw data",
  "Split into train and test sets",
  "Fit the pipeline (scaler + model) on the training set",
  "Score the pipeline on the test set",
  "Save the fitted pipeline and predict new members",
];
export const PIPE_START = [2, 4, 0, 3, 1].map((i) => PIPE_STEPS[i]);
export const scaleCheck = scaler; // re-exported for tests of the scaling step
