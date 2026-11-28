/** Numbers behind the Charts-track widgets, computed from the lesson data (and checked in tests). */
import { sales, type SaleRow } from "../data/datasets";

const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
const known = (rows: SaleRow[]) => rows.filter((s) => s.amount !== null);

export const CITIES = ["London", "New York", "Tokyo"] as const;
export const PRODUCTS = ["Coffee", "Tea"] as const;

/** Week (ending Sunday) of an ISO date, as YYYY-MM-DD; matches pandas resample("W"). */
export function weekEnding(d: string): string {
  const t = new Date(d + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() + ((7 - t.getUTCDay()) % 7));
  return t.toISOString().slice(0, 10);
}

export const WEEKS = [...new Set(sales.map((s) => weekEnding(s.sale_date)))].sort();
export const weekLabel = (w: string) => new Date(w + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function revenueByCity(rows: SaleRow[] = sales) {
  return CITIES.map((c) => ({ label: c as string, value: sum(known(rows).filter((s) => s.city === c).map((s) => s.amount!)) }));
}
export function revenueByWeek(rows: SaleRow[] = sales) {
  return WEEKS.map((w) => sum(known(rows).filter((s) => weekEnding(s.sale_date) === w).map((s) => s.amount!)));
}

export interface Filters { city: string; product: string }
export function dashboard(f: Filters) {
  const rows = sales.filter((s) => (f.city === "All" || s.city === f.city) && (f.product === "All" || s.product === f.product));
  const amounts = known(rows).map((s) => s.amount!);
  const revenue = sum(amounts);
  return {
    rows,
    revenue,
    orders: rows.length,
    avg: amounts.length ? Math.round((revenue / amounts.length) * 100) / 100 : 0,
    missing: rows.length - amounts.length,
    byProduct: PRODUCTS.map((p) => ({ label: p as string, value: sum(known(rows).filter((s) => s.product === p).map((s) => s.amount!)) })),
    byWeek: revenueByWeek(rows),
  };
}
