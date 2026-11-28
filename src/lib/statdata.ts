/**
 * Data and math for the Statistics track. Everything is deterministic (seeded), so the same numbers
 * appear in the Python examples (which read the CSVs made from these rows), the widgets and the tests.
 */
import { sum, mean, median, stdev } from "./stats";

/** A small, fast seeded random generator (mulberry32). Returns numbers in [0, 1). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** A standard normal draw (Box–Muller). */
export const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;

export const STAT_CITIES = ["London", "New York", "Tokyo"] as const;
export interface CoffeeOrder { order_id: number; city: string; amount: number; wait_min: number }

/**
 * All 600 orders at Maya's coffee chain in one November day-part (the "population").
 * amount: most orders are a drink or two ($3–$12) with a few large office orders, so it's right-skewed.
 * wait_min: minutes from paying to pickup, roughly bell-shaped. Tokyo's new ordering screen makes it a bit faster.
 */
export const COFFEE_ORDERS: CoffeeOrder[] = (() => {
  const r = rng(2026);
  const waitMean: Record<string, number> = { London: 4.4, "New York": 4.2, Tokyo: 3.8 };
  const rows: CoffeeOrder[] = [];
  for (let i = 1; i <= 600; i++) {
    const city = STAT_CITIES[(i - 1) % 3];
    const big = r() < 0.03;
    const amount = big ? 30 + r() * 90 : Math.exp(1.85 + 0.42 * gauss(r));
    const wait = Math.max(0.8, waitMean[city] + 1.1 * gauss(r));
    rows.push({ order_id: i, city, amount: round(Math.max(2.5, amount), 2), wait_min: round(wait, 1) });
  }
  return rows;
})();

/** 30 November days in London: temperature and what sold. Temperature drives both iced drinks and park visitors. */
export interface WeatherDay { day: number; temp_c: number; hot_drinks: number; iced_drinks: number; park_visitors: number }
export const LONDON_DAYS: WeatherDay[] = (() => {
  const r = rng(11);
  return Array.from({ length: 30 }, (_, i) => {
    const temp = round(6 + r() * 16, 1);
    return {
      day: i + 1,
      temp_c: temp,
      hot_drinks: Math.round(150 - 3.2 * temp + 9 * gauss(r)),
      iced_drinks: Math.round(4 + 2.6 * temp + 6 * gauss(r)),
      park_visitors: Math.round(150 + 38 * temp + 90 * gauss(r)),
    };
  });
})();

/** The A/B test: the app's checkout with (B) and without (A) a one-tap "Order again" button. */
export const AB = { a: { visitors: 2400, orders: 96 }, b: { visitors: 2380, orders: 131 } };

// ---------- math ----------
export { sum, mean, median };
/** Sample standard deviation (n − 1), like pandas .std(). */
export const sd = (v: number[]) => stdev(v, true);
/** Pearson correlation. */
export function corr(x: number[], y: number[]) {
  const mx = mean(x), my = mean(y);
  const sxy = sum(x.map((v, i) => (v - mx) * (y[i] - my)));
  return sxy / Math.sqrt(sum(x.map((v) => (v - mx) ** 2)) * sum(y.map((v) => (v - my) ** 2)));
}
/** Complementary error function (Numerical Recipes' Chebyshev fit, relative error below 1.2e-7). */
function erfc(x: number): number {
  const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}
/** P(Z ≤ z) for a standard normal. */
export const normCdf = (z: number) => 0.5 * erfc(-z / Math.SQRT2);
export const normPdf = (z: number) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
/** z for a two-sided confidence level (0.90 → 1.645, 0.95 → 1.96, 0.99 → 2.576). */
export const zFor = (level: number) => ({ 0.9: 1.645, 0.95: 1.96, 0.99: 2.576 } as Record<number, number>)[level];

/** Two-proportion z-test, as in statsmodels' proportions_ztest (pooled), plus a 95% CI for the difference (unpooled). */
export function abTest(a: { visitors: number; orders: number }, b: { visitors: number; orders: number }) {
  const pa = a.orders / a.visitors, pb = b.orders / b.visitors;
  const pool = (a.orders + b.orders) / (a.visitors + b.visitors);
  const se0 = Math.sqrt(pool * (1 - pool) * (1 / a.visitors + 1 / b.visitors));
  const z = (pb - pa) / se0;
  const p = 2 * (1 - normCdf(Math.abs(z)));
  const se = Math.sqrt(pa * (1 - pa) / a.visitors + pb * (1 - pb) / b.visitors);
  const diff = pb - pa;
  return { pa, pb, diff, lift: diff / pa, z, p, low: diff - 1.96 * se, high: diff + 1.96 * se };
}
/** Visitors needed per group to detect a change from rate p1 to p2 (two-sided α = 0.05, 80% power). */
export function sampleSize(p1: number, p2: number) {
  const za = 1.96, zb = 0.8416, pbar = (p1 + p2) / 2;
  const n = (za * Math.sqrt(2 * pbar * (1 - pbar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2;
  return Math.ceil(n);
}

/** Draw n items without replacement, using the given random generator. */
export function sample<T>(pop: T[], n: number, r: () => number): T[] {
  const idx = pop.map((_, i) => i);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(r() * (idx.length - i));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, n).map((i) => pop[i]);
}

/** Counts of values in equal-width bins [lo, lo+w), … (the last bin includes hi). */
export function histogram(v: number[], lo: number, hi: number, bins: number) {
  const w = (hi - lo) / bins, counts = Array(bins).fill(0);
  v.forEach((x) => { if (x >= lo && x <= hi) counts[Math.min(bins - 1, Math.floor((x - lo) / w))]++; });
  return counts.map((c, i) => ({ lo: lo + i * w, hi: lo + (i + 1) * w, count: c }));
}

export const amounts = COFFEE_ORDERS.map((o) => o.amount);
export const waits = COFFEE_ORDERS.map((o) => o.wait_min);
export const waitsIn = (city: string) => COFFEE_ORDERS.filter((o) => o.city === city).map((o) => o.wait_min);
