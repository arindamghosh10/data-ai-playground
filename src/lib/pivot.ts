/** Pivot table logic (used by the PivotBuilder widget and checked in tests). */
import type { OrderRow } from "../data/datasets";

export type Field = "city" | "product";
export type Agg = "Sum" | "Count" | "Average";

export interface Pivot {
  rowKeys: string[];
  colKeys: string[];
  cell: (r: string, c: string) => number | null;
  rowTotal: (r: string) => number;
  colTotal: (c: string) => number;
  grand: number;
}

export function pivot(rows: OrderRow[], rowField: Field, colField: Field | null, agg: Agg): Pivot {
  const uniq = (f: Field) => [...new Set(rows.map((o) => o[f]))].sort();
  const rowKeys = uniq(rowField);
  const colKeys = colField ? uniq(colField) : ["Total"];
  const pick = (pred: (o: OrderRow) => boolean) => rows.filter(pred).map((o) => o.amount);
  const calc = (v: number[]): number | null => {
    if (!v.length) return agg === "Count" ? 0 : null;
    if (agg === "Count") return v.length;
    const s = v.reduce((a, b) => a + b, 0);
    return agg === "Sum" ? s : Math.round((s / v.length) * 10) / 10;
  };
  return {
    rowKeys,
    colKeys,
    cell: (r, c) => calc(pick((o) => o[rowField] === r && (!colField || o[colField] === c))),
    rowTotal: (r) => calc(pick((o) => o[rowField] === r)) ?? 0,
    colTotal: (c) => calc(pick((o) => !colField || o[colField] === c)) ?? 0,
    grand: calc(rows.map((o) => o.amount)) ?? 0,
  };
}
