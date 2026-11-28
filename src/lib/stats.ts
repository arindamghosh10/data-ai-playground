/** Small, exact statistics helpers used by lessons, widgets and the tests that check lesson numbers. */
export const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
export const mean = (v: number[]) => sum(v) / v.length;
export function median(v: number[]): number {
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export function mode(v: number[]): number[] {
  const c = new Map<number, number>();
  v.forEach((x) => c.set(x, (c.get(x) ?? 0) + 1));
  const top = Math.max(...c.values());
  return top === 1 ? [] : [...c.entries()].filter(([, n]) => n === top).map(([x]) => x).sort((a, b) => a - b);
}
export const range = (v: number[]) => Math.max(...v) - Math.min(...v);
/** Standard deviation. sample=true divides by n−1 (Excel STDEV.S, pandas .std()); false divides by n (STDEV.P, NumPy np.std). */
export function stdev(v: number[], sample = false): number {
  const m = mean(v);
  return Math.sqrt(sum(v.map((x) => (x - m) ** 2)) / (v.length - (sample ? 1 : 0)));
}
export const round = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
