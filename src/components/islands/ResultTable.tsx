import type { QueryResult } from "../../lib/sql";

export default function ResultTable({ result }: { result: QueryResult }) {
  if (!result.columns.length) return <p class="isl-status">The query ran, but returned no rows.</p>;
  const num = result.columns.map((_, i) => result.rows.length > 0 && result.rows.every((r) => typeof r[i] === "number" || r[i] === null));
  const fmt = (v: string | number | null) => (v === null ? "NULL" : typeof v === "number" && !Number.isInteger(v) ? String(Math.round(v * 100) / 100) : String(v));
  return (
    <div class="isl-result">
      <table>
        <thead><tr>{result.columns.map((c, i) => <th class={num[i] ? "n" : ""}>{c}</th>)}</tr></thead>
        <tbody>
          {result.rows.map((r) => <tr>{r.map((v, i) => <td class={num[i] ? "n" : ""}>{fmt(v)}</td>)}</tr>)}
        </tbody>
      </table>
      <p class="isl-status" style="padding:4px 10px">{result.rows.length} {result.rows.length === 1 ? "row" : "rows"}</p>
    </div>
  );
}
