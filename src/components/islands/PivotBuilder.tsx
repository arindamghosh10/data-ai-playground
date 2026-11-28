import { useState } from "preact/hooks";
import { orders } from "../../data/datasets";
import { pivot, type Agg, type Field } from "../../lib/pivot";
import "./islands.css";

/** Build a pivot table from Maya's orders by choosing rows, columns and how to summarize. */
export default function PivotBuilder() {
  const [rowField, setRow] = useState<Field>("city");
  const [colField, setCol] = useState<Field | "none">("none");
  const [agg, setAgg] = useState<Agg>("Sum");
  const p = pivot(orders, rowField, colField === "none" ? null : colField, agg);
  const fmt = (v: number | null) => (v === null ? "" : agg === "Count" ? String(v) : `$${v}`);
  const showCols = colField !== "none";

  return (
    <div class="pg">
      <div class="te-filters">
        <label>Rows
          <select value={rowField} onChange={(e) => { const v = (e.target as HTMLSelectElement).value as Field; setRow(v); if (colField === v) setCol("none"); }}>
            <option value="city">city</option><option value="product">product</option>
          </select>
        </label>
        <label>Columns
          <select value={colField} onChange={(e) => setCol((e.target as HTMLSelectElement).value as Field | "none")}>
            <option value="none">(none)</option>
            {(["city", "product"] as Field[]).filter((f) => f !== rowField).map((f) => <option value={f}>{f}</option>)}
          </select>
        </label>
        <label>Values
          <select value={agg} onChange={(e) => setAgg((e.target as HTMLSelectElement).value as Agg)}>
            <option value="Sum">Sum of amount</option><option value="Count">Count of orders</option><option value="Average">Average of amount</option>
          </select>
        </label>
      </div>
      <div class="isl-result">
        <table aria-label="Pivot table">
          <thead><tr><th>{rowField}</th>{showCols && p.colKeys.map((c) => <th class="n">{c}</th>)}<th class="n">Grand total</th></tr></thead>
          <tbody>
            {p.rowKeys.map((r) => (
              <tr><td>{r}</td>{showCols && p.colKeys.map((c) => <td class="n">{fmt(p.cell(r, c))}</td>)}<td class="n"><b>{fmt(p.rowTotal(r))}</b></td></tr>
            ))}
            <tr class="pv-total"><td><b>Grand total</b></td>{showCols && p.colKeys.map((c) => <td class="n"><b>{fmt(p.colTotal(c))}</b></td>)}<td class="n"><b>{fmt(p.grand)}</b></td></tr>
          </tbody>
        </table>
      </div>
      <p class="isl-status" aria-live="polite">
        {agg === "Count" ? "Count of orders" : `${agg} of amount`} by {rowField}{showCols ? ` and ${colField}` : ""}.
      </p>
    </div>
  );
}
