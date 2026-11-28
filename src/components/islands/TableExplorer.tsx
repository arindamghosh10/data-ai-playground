import { useState } from "preact/hooks";
import { orders, type OrderRow } from "../../data/datasets";
import "./islands.css";

type Key = keyof OrderRow;
const COLS: Key[] = ["order_id", "city", "product", "amount"];
const numeric = (k: Key) => k === "amount" || k === "order_id";

/** Maya's orders with clickable sort headers and filters, like a spreadsheet's Sort & Filter. */
export default function TableExplorer() {
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 } | null>(null);
  const [city, setCity] = useState("All");
  const [product, setProduct] = useState("All");
  const [minAmount, setMinAmount] = useState("");

  const min = Number(minAmount);
  let view = orders.filter(
    (o) => (city === "All" || o.city === city) && (product === "All" || o.product === product) && (minAmount === "" || !Number.isFinite(min) || o.amount >= min),
  );
  if (sort) view = [...view].sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : a[sort.key] < b[sort.key] ? -1 : 0) * sort.dir);

  const cycle = (key: Key) => setSort(!sort || sort.key !== key ? { key, dir: 1 } : sort.dir === 1 ? { key, dir: -1 } : null);
  const sortText = !sort
    ? "Not sorted (original order)"
    : `Sorted by ${sort.key}, ${numeric(sort.key) ? (sort.dir === 1 ? "smallest first" : "largest first") : sort.dir === 1 ? "A to Z" : "Z to A"}`;
  const cities = ["All", ...new Set(orders.map((o) => o.city))];

  return (
    <div class="pg">
      <div class="te-filters">
        <label>City <select value={city} onChange={(e) => setCity((e.target as HTMLSelectElement).value)}>{cities.map((c) => <option>{c}</option>)}</select></label>
        <label>Product <select value={product} onChange={(e) => setProduct((e.target as HTMLSelectElement).value)}>{["All", "Coffee", "Tea"].map((c) => <option>{c}</option>)}</select></label>
        <label>Amount at least <input type="number" inputMode="numeric" value={minAmount} placeholder="any" onInput={(e) => setMinAmount((e.target as HTMLInputElement).value)} /></label>
        <button type="button" class="btn ghost small" onClick={() => { setSort(null); setCity("All"); setProduct("All"); setMinAmount(""); }}>Clear all</button>
      </div>
      <div class="isl-result">
        <table>
          <thead>
            <tr>
              {COLS.map((k) => (
                <th class={numeric(k) ? "n" : ""} aria-sort={sort?.key === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
                  <button type="button" class="te-sort" onClick={() => cycle(k)}>
                    {k} <span aria-hidden="true">{sort?.key === k ? (sort.dir === 1 ? "▲" : "▼") : "↕"}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{view.map((o) => <tr><td class="n">{o.order_id}</td><td>{o.city}</td><td>{o.product}</td><td class="n">{o.amount}</td></tr>)}</tbody>
        </table>
        {!view.length && <p class="isl-status" style="padding:8px 10px">No rows match these filters.</p>}
      </div>
      <p class="isl-status te-status" aria-live="polite">Showing <b>{view.length}</b> of {orders.length} rows · {sortText}. Tap a column name to sort.</p>
    </div>
  );
}
