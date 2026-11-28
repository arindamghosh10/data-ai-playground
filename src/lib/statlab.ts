/** Pure logic behind the Statistics widgets (kept separate so tests can check every number they show). */
import { AB, abTest, amounts, COFFEE_ORDERS, corr, histogram, LONDON_DAYS, mean, median, normCdf, rng, sample, sampleSize, sd, waits, zFor, type WeatherDay } from "./statdata";

// ---- Distributions ----
export type DistColumn = "amount" | "wait";
export const DIST = {
  amount: { values: amounts, outlier: 500, lo: 0, hi: 30, bins: 10, unit: "$", name: "Order amount" },
  wait: { values: waits, outlier: 30, lo: 0, hi: 8, bins: 8, unit: "min", name: "Wait time" },
} as const;
/** Summary and histogram for the distribution lab. Values above the last bin are counted in it ("and more"). */
export function distLab(col: DistColumn, withOutlier: boolean) {
  const d = DIST[col];
  const v = withOutlier ? [...d.values, d.outlier] : [...d.values];
  const bins = histogram(v.map((x) => Math.min(x, d.hi)), d.lo, d.hi, d.bins);
  return { n: v.length, mean: mean(v), median: median(v), sd: sd(v), bins };
}

// ---- The normal curve ----
export const WAIT_MEAN = mean(waits), WAIT_SD = sd(waits);
export function normalAt(x: number) {
  const z = (x - WAIT_MEAN) / WAIT_SD;
  return { z, model: normCdf(z), data: waits.filter((w) => w <= x).length / waits.length };
}

// ---- Sampling ----
/** Draw `count` samples of size n from all 600 wait times; returns their means. */
export function drawMeans(r: () => number, n: number, count: number) {
  return Array.from({ length: count }, () => mean(sample(waits, n, r)));
}
export const SAMPLING_BINS = { lo: 2.5, hi: 6, bins: 14 };

// ---- Confidence intervals ----
export interface Interval { mean: number; low: number; high: number; hit: boolean }
export function drawIntervals(r: () => number, n: number, level: number, count: number): Interval[] {
  const z = zFor(level);
  return Array.from({ length: count }, () => {
    const s = sample(waits, n, r), m = mean(s), se = sd(s) / Math.sqrt(n);
    return { mean: m, low: m - z * se, high: m + z * se, hit: m - z * se <= WAIT_MEAN && WAIT_MEAN <= m + z * se };
  });
}

// ---- Correlation ----
type Col = Exclude<keyof WeatherDay, "day">;
export const PAIRS: { id: string; x: Col; y: Col; xTitle: string; yTitle: string; verdict: string; causal: "yes" | "no" }[] = [
  { id: "temp-hot", x: "temp_c", y: "hot_drinks", xTitle: "temperature (°C)", yTitle: "hot drinks", causal: "yes", verdict: "Strong negative correlation, and a believable cause: on warm days people want fewer hot drinks. Still, correlation alone doesn't prove it; the cause comes from what we know about people." },
  { id: "temp-iced", x: "temp_c", y: "iced_drinks", xTitle: "temperature (°C)", yTitle: "iced drinks", causal: "yes", verdict: "Strong positive correlation with an obvious direction: heat makes people buy iced drinks, not the other way around." },
  { id: "iced-park", x: "iced_drinks", y: "park_visitors", xTitle: "iced drinks", yTitle: "park visitors", causal: "no", verdict: "Correlated, but neither causes the other. A third variable, temperature, drives both. Giving away iced drinks wouldn't fill the park." },
];
export function pairData(id: string) {
  const p = PAIRS.find((q) => q.id === id)!;
  const xs = LONDON_DAYS.map((d) => d[p.x]), ys = LONDON_DAYS.map((d) => d[p.y]);
  return { ...p, r: corr(xs, ys), points: LONDON_DAYS.map((d) => ({ x: d[p.x], y: d[p.y], label: `Nov ${d.day}` })) };
}

// ---- Hypothesis test (permutation) ----
const first20 = (city: string) => COFFEE_ORDERS.filter((o) => o.city === city).slice(0, 20).map((o) => o.wait_min);
export const LONDON20 = first20("London"), TOKYO20 = first20("Tokyo");
export const OBSERVED = mean(LONDON20) - mean(TOKYO20);
/** Shuffle the 40 waits `count` times and return the differences (first 20 − last 20). */
export function shuffleDiffs(r: () => number, count: number) {
  const both = [...LONDON20, ...TOKYO20];
  return Array.from({ length: count }, () => {
    const s = sample(both, both.length, r);
    return mean(s.slice(0, 20)) - mean(s.slice(20));
  });
}
/** At least as far from 0 as the observed gap (with a tiny tolerance, so equal gaps count as equal). */
export const extreme = (d: number) => Math.abs(d) >= Math.abs(OBSERVED) - 1e-9;
/** Bins exactly as wide as the observed gap, so "as extreme" bins line up with bar edges. */
const W_OBS = Math.abs(OBSERVED);
export const PERM_BINS = { lo: -7 * W_OBS, hi: 7 * W_OBS, bins: 14 };

export { rng };

/** Numbers quoted in the Statistics lessons, computed from the data (and checked against Python in tests). */
const within = (k: number) => waits.filter((w) => Math.abs(w - WAIT_MEAN) <= k * WAIT_SD).length / waits.length;
const ab = abTest(AB.a, AB.b);
export const F = {
  amountMean: mean(amounts).toFixed(2),
  amountMedian: median(amounts).toFixed(2),
  bigOrders: amounts.filter((a) => a >= 30).length,
  waitMean: WAIT_MEAN.toFixed(2),
  waitSd: WAIT_SD.toFixed(2),
  within1: (within(1) * 100).toFixed(1), within2: (within(2) * 100).toFixed(1), within3: (within(3) * 100).toFixed(1),
  z7: ((7 - WAIT_MEAN) / WAIT_SD).toFixed(2),
  se30: (WAIT_SD / Math.sqrt(30)).toFixed(3),
  rTempHot: pairData("temp-hot").r.toFixed(2), rTempIced: pairData("temp-iced").r.toFixed(2), rIcedPark: pairData("iced-park").r.toFixed(2),
  observed: OBSERVED.toFixed(3),
  pa: (ab.pa * 100).toFixed(2), pb: (ab.pb * 100).toFixed(2), lift: (ab.lift * 100).toFixed(1), abP: ab.p.toFixed(4),
  abLow: (ab.low * 100).toFixed(2), abHigh: (ab.high * 100).toFixed(2),
  sampleSize: sampleSize(0.04, 0.05).toLocaleString("en-US"),
};
