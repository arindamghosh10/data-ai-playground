/** Step data for the later SQL topics' animations, built from the `sales` and `customers` tables. */
import type { AnimRow, AnimStep } from "../../components/animations/StepAnimation";
import { customers, sales, type SaleRow } from "../datasets";

/** Fewer columns, so tables fit on a phone without sideways scrolling. */
type Col = keyof SaleRow;
const pick = (cols: Col[]) => (s: SaleRow, state?: AnimRow["state"], extra: (string | number | null)[] = []): AnimRow => ({ id: s.sale_id, cells: [...cols.map((c) => s[c] as string | number | null), ...extra], state });
const CITY_AMT: Col[] = ["sale_id", "city", "amount"];
const DATE_AMT: Col[] = ["sale_id", "sale_date", "amount"];
const ID_AMT: Col[] = ["sale_id", "amount"];
const known = sales.filter((s) => s.amount !== null);
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
const r2 = (x: number) => Math.round(x * 100) / 100;

export const nullSteps: AnimStep[] = [
  { caption: "One sale has no amount: it's NULL, meaning unknown. Not zero, not empty text: unknown.", tables: [{ title: "sales", columns: CITY_AMT, rows: sales.map((s) => pick(CITY_AMT)(s, s.amount === null ? "hit" : undefined)), hotCols: [2] }] },
  { caption: `COUNT(*) counts all ${sales.length} rows. COUNT(amount), SUM and AVG skip the NULL and use the ${known.length} known amounts.`, tables: [{ title: "what the functions see", columns: CITY_AMT, rows: sales.map((s) => pick(CITY_AMT)(s, s.amount === null ? "out" : undefined)), hotCols: [2] }] },
  { caption: `So AVG(amount) = ${sum(known.map((s) => s.amount!))} ÷ ${known.length} ≈ ${r2(sum(known.map((s) => s.amount!)) / known.length)}. If you treat the NULL as 0 instead, it's ÷ ${sales.length} ≈ ${r2(sum(known.map((s) => s.amount!)) / sales.length)}. Different answers: decide which one you mean.`, tables: [{ title: "two different averages", columns: ["method", "sum", "count", "average"], rows: [
    { id: "skip", cells: ["skip the NULL (AVG)", sum(known.map((s) => s.amount!)), known.length, r2(sum(known.map((s) => s.amount!)) / known.length)], state: "new" },
    { id: "zero", cells: ["NULL as 0 (COALESCE)", sum(known.map((s) => s.amount!)), sales.length, r2(sum(known.map((s) => s.amount!)) / sales.length)], state: "new" },
  ] }] },
];

const size = (a: number | null) => (a === null ? "unknown" : a >= 100 ? "big" : a >= 60 ? "medium" : "small");
export const caseSteps: AnimStep[] = [
  { caption: "We want a label for every sale: big, medium or small.", tables: [{ title: "sales", columns: CITY_AMT, rows: sales.map((s) => pick(CITY_AMT)(s)), hotCols: [2] }] },
  { caption: "CASE checks each row against the WHEN tests, top to bottom, and writes the label of the first test that's true.", tables: [{ title: "sales + size", columns: [...CITY_AMT, "size"], rows: sales.map((s) => pick(CITY_AMT)(s, "new", [size(s.amount)])), hotCols: [3] }] },
  { caption: "Then you can group by the new label like any other column.", tables: [{ title: "GROUP BY size", columns: ["size", "sales"], rows: ["medium", "big", "small", "unknown"].map((k) => ({ id: k, cells: [k, sales.filter((s) => size(s.amount) === k).length] })) }] },
];

const week = (d: string) => {
  const t = new Date(d + "T00:00:00Z");
  const jan1 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const day = Math.floor((t.getTime() - jan1.getTime()) / 86400000);
  // SQLite %W: week of year, Monday as the first day of the week.
  return String(Math.floor((day + ((jan1.getUTCDay() + 6) % 7)) / 7)).padStart(2, "0");
};
export const dateSteps: AnimStep[] = [
  { caption: "Each sale has a date, stored as YYYY-MM-DD. This order sorts correctly as text, from oldest to newest.", tables: [{ title: "sales", columns: DATE_AMT, rows: sales.map((s) => pick(DATE_AMT)(s)), hotCols: [1] }] },
  { caption: "strftime('%W', sale_date) pulls out the week number. strftime('%Y-%m', …) would give the month.", tables: [{ title: "sales + week", columns: [...DATE_AMT, "week"], rows: sales.map((s) => pick(DATE_AMT)(s, "new", [week(s.sale_date)])), hotCols: [3] }] },
  { caption: "Group by the week to get weekly revenue: a time series you could chart as a line.", tables: [{ title: "revenue per week", columns: ["week", "revenue"], rows: [...new Set(sales.map((s) => week(s.sale_date)))].map((w) => ({ id: w, cells: [w, sum(sales.filter((s) => week(s.sale_date) === w && s.amount !== null).map((s) => s.amount!))], state: "new" as const })) }] },
];

const avg = sum(known.map((s) => s.amount!)) / known.length;
export const subquerySteps: AnimStep[] = [
  { caption: "Question: which sales were above average? First we need the average, which is itself a query.", tables: [{ title: "inner query: SELECT AVG(amount) FROM sales", columns: ["AVG(amount)"], rows: [{ id: "avg", cells: [r2(avg)], state: "new" }] }] },
  { caption: `The inner query runs first and becomes a number: ${r2(avg)}. The outer query compares every sale with it.`, tables: [{ title: "outer query: WHERE amount > (…)", columns: CITY_AMT, rows: sales.map((s) => pick(CITY_AMT)(s, s.amount !== null && s.amount > avg ? "hit" : "out")), hotCols: [2] }] },
  { caption: `Result: the ${known.filter((s) => s.amount! > avg).length} sales above average.`, tables: [{ title: "result", columns: CITY_AMT, rows: [...sales].filter((s) => s.amount !== null && s.amount > avg).sort((a, b) => b.amount! - a.amount!).map((s) => pick(CITY_AMT)(s, "hit")) }] },
];

const cityTotals = ["London", "New York", "Tokyo"].map((c) => ({ c, t: sum(sales.filter((s) => s.city === c && s.amount !== null).map((s) => s.amount!)) })).sort((a, b) => b.t - a.t);
export const cteSteps: AnimStep[] = [
  { caption: "WITH city_totals AS (…) runs the first step and gives its result a name, like a temporary table.", tables: [{ title: "city_totals (step 1)", columns: ["city", "total"], rows: cityTotals.map(({ c, t }) => ({ id: c, cells: [c, t], state: "new" as const })) }] },
  { caption: "The main query reads city_totals as if it were a real table, and filters it: total > 300.", tables: [{ title: "SELECT … FROM city_totals WHERE total > 300", columns: ["city", "total"], rows: cityTotals.map(({ c, t }) => ({ id: c, cells: [c, t], state: t > 300 ? ("hit" as const) : ("out" as const) })) }] },
  { caption: "Long analyses read top to bottom as named steps, instead of subqueries nested inside each other.", tables: [{ title: "result", columns: ["city", "total"], rows: cityTotals.filter(({ t }) => t > 300).map(({ c, t }) => ({ id: c, cells: [c, t], state: "hit" as const })) }] },
];

const byCity = (c: string) => known.filter((s) => s.city === c).sort((a, b) => b.amount! - a.amount!);
export const windowSteps: AnimStep[] = [
  { caption: "GROUP BY city would squash each city into one row. A window function keeps every row instead.", tables: [{ title: "sales with an amount", columns: CITY_AMT, rows: [...known].sort((a, b) => a.city.localeCompare(b.city) || b.amount! - a.amount!).map((s) => pick(CITY_AMT)(s)) }] },
  { caption: "PARTITION BY city splits the rows into groups (windows) without removing any.", tables: ["London", "New York", "Tokyo"].map((c) => ({ title: `window: ${c}`, columns: ID_AMT, rows: byCity(c).map((s) => pick(ID_AMT)(s)) })) },
  { caption: "RANK() OVER (… ORDER BY amount DESC) numbers the rows inside each window. Every sale keeps its own row, plus a rank.", tables: ["London", "New York", "Tokyo"].map((c) => ({ title: `window: ${c}`, columns: [...ID_AMT, "rank"], rows: byCity(c).map((s, i) => pick(ID_AMT)(s, i === 0 ? "hit" : "new", [i + 1])), hotCols: [2] })) },
];

const products = [[1, "Coffee", 4.5], [2, "Tea", 3.0]] as const;
export const createSteps: AnimStep[] = [
  { caption: "CREATE TABLE makes an empty table: column names, types and rules, but no rows yet.", tables: [
    { title: "design of products", columns: ["column", "type", "rule"], rows: [["product_id", "INTEGER", "PRIMARY KEY"], ["name", "TEXT", "NOT NULL"], ["price", "REAL", "CHECK > 0"]].map((r) => ({ id: "d" + r[0], cells: r, state: "new" as const })) },
    { title: "products", columns: ["product_id", "name", "price"], rows: [] },
  ] },
  { caption: "INSERT INTO adds rows.", tables: [{ title: "products", columns: ["product_id", "name", "price"], rows: products.map((p) => ({ id: p[0], cells: [...p], state: "new" as const })) }] },
  { caption: "UPDATE … SET price = 5.0 WHERE name = 'Coffee' changes only the matching row.", tables: [{ title: "products", columns: ["product_id", "name", "price"], rows: [{ id: 1, cells: [1, "Coffee", 5.0], state: "hit" }, { id: 2, cells: [2, "Tea", 3.0] }] }] },
  { caption: "INSERT a row with price 0, and the CHECK rule refuses it. Rules keep bad data out.", tables: [{ title: "products", columns: ["product_id", "name", "price"], rows: [{ id: 1, cells: [1, "Coffee", 5.0] }, { id: 2, cells: [2, "Tea", 3.0] }, { id: 3, cells: [3, "Free sample", 0], state: "out" }] }] },
];

const users = [42, 7, 42, 13, 99, 42, 7, 13];
export const indexSteps: AnimStep[] = [
  { caption: "Without an index, finding user 42 means reading every row from top to bottom: a SCAN. Fine for 8 rows, slow for 100 million.", tables: [{ title: "events (as stored)", columns: ["event_id", "user_id"], rows: users.map((u, i) => ({ id: "e" + i, cells: [i + 1, u], state: u === 42 ? ("hit" as const) : undefined })), hotCols: [1] }] },
  { caption: "An index is a separate, sorted list of user_id values, each pointing to its rows. Like the index at the back of a book.", tables: [{ title: "index on user_id (sorted)", columns: ["user_id", "points to event_id"], rows: [...new Set(users)].sort((a, b) => a - b).map((u) => ({ id: "i" + u, cells: [u, users.map((x, i) => (x === u ? i + 1 : null)).filter((x) => x !== null).join(", ")], state: "new" as const })) }] },
  { caption: "To find user 42, the database jumps through the sorted index (a SEARCH) and goes straight to events 1, 3 and 6.", tables: [{ title: "index on user_id (sorted)", columns: ["user_id", "points to event_id"], rows: [...new Set(users)].sort((a, b) => a - b).map((u) => ({ id: "i" + u, cells: [u, users.map((x, i) => (x === u ? i + 1 : null)).filter((x) => x !== null).join(", ")], state: u === 42 ? ("hit" as const) : ("dim" as const) })) }] },
];

export const customerCount = customers.length;
