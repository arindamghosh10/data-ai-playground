/** Step data for the pandas & NumPy track's animations. Built from the lesson data. */
import type { AnimStep } from "../../components/animations/StepAnimation";
import { customers, orders, sales } from "../datasets";
import { londonCups, days } from "../basics";

const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
const fmt = (v: number | null) => (v === null ? "NaN" : v);

export const numpySteps: AnimStep[] = [
  { caption: "A NumPy array holds numbers of one type, side by side in memory. Here: London's cups for a week.", tables: [{ title: "cups (array)", columns: ["position", "value"], rows: londonCups.map((v, i) => ({ id: i, cells: [i, v] })) }] },
  { caption: "cups * 2 doubles every value in one go, with no loop. This is called vectorized math, and it's very fast.", tables: [{ title: "cups * 2", columns: ["position", "value", "× 2"], rows: londonCups.map((v, i) => ({ id: i, cells: [i, v, v * 2], state: "new" as const })), hotCols: [2] }] },
  { caption: "cups > 50 makes a True/False mask; cups[mask] keeps only the True values.", tables: [{ title: "cups > 50", columns: ["position", "value", "mask"], rows: londonCups.map((v, i) => ({ id: i, cells: [i, v, v > 50 ? "True" : "False"], state: v > 50 ? ("hit" as const) : ("dim" as const) })), hotCols: [2] }] },
];

const csvRows = orders.slice(0, 4);
export const dataframeSteps: AnimStep[] = [
  { caption: "A CSV file is lines of text.", tables: [{ title: "/data/orders.csv", columns: ["text"], rows: ["order_id,city,product,amount", ...csvRows.map((o) => `${o.order_id},${o.city},${o.product},${o.amount}`)].map((l, i) => ({ id: "t" + i, cells: [l] })) }] },
  { caption: "pd.read_csv turns it into a DataFrame: named columns, a type for each column, and an index (row labels 0, 1, 2…).", tables: [{ title: "df", columns: ["index", "city", "product", "amount"], rows: csvRows.map((o, i) => ({ id: o.order_id, cells: [i, o.city, o.product, o.amount], state: "new" as const })), hotCols: [0] }] },
  { caption: "One column, df[\"amount\"], is a Series: values plus the same index. sum(), mean() and friends work on it.", tables: [{ title: "df[\"amount\"] (a Series)", columns: ["index", "amount"], rows: csvRows.map((o, i) => ({ id: o.order_id, cells: [i, o.amount], state: "hit" as const })) }] },
];

export const selectingSteps: AnimStep[] = [
  { caption: "df[\"amount\"] > 100 checks every row and gives a column of True/False: a mask.", tables: [{ title: "mask", columns: ["index", "city", "amount", "> 100"], rows: orders.map((o, i) => ({ id: o.order_id, cells: [i, o.city, o.amount, o.amount > 100 ? "True" : "False"] })), hotCols: [3] }] },
  { caption: "df[mask] keeps the rows where the mask is True. The others are left out.", tables: [{ title: "df[df[\"amount\"] > 100]", columns: ["index", "city", "amount", "> 100"], rows: orders.map((o, i) => ({ id: o.order_id, cells: [i, o.city, o.amount, o.amount > 100 ? "True" : "False"], state: o.amount > 100 ? ("hit" as const) : ("out" as const) })) }] },
  { caption: "The result keeps the original index labels (0 and 4), so you can always trace rows back.", tables: [{ title: "big", columns: ["index", "city", "amount"], rows: orders.map((o, i) => ({ o, i })).filter(({ o }) => o.amount > 100).map(({ o, i }) => ({ id: o.order_id, cells: [i, o.city, o.amount], state: "hit" as const })) }] },
];

const messy = [[1, " new york ", "coffee", "$120.00"], [3, "TOKYO", "Coffee", "60"], [3, "TOKYO", "Coffee", "60"], [5, "london", "Coffee", "$1,160.00"]] as const;
export const cleaningSteps: AnimStep[] = [
  { caption: "A messy export: extra spaces, mixed capitals, dollar signs in numbers, and a repeated row.", tables: [{ title: "raw", columns: ["id", "city", "product", "amount"], rows: messy.map((r, i) => ({ id: "r" + i, cells: [...r] })) }] },
  { caption: "str.strip().str.title() fixes the cities; str.title() fixes the products.", tables: [{ title: "after text cleaning", columns: ["id", "city", "product", "amount"], rows: messy.map((r, i) => ({ id: "r" + i, cells: [r[0], r[1].trim().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\B\w/g, (c) => c.toLowerCase()), "Coffee", r[3]] })), hotCols: [1, 2] }] },
  { caption: "Removing $ and , and converting to float makes amount a real number column.", tables: [{ title: "after fixing amounts", columns: ["id", "city", "product", "amount"], rows: messy.map((r, i) => ({ id: "r" + i, cells: [r[0], ["New York", "Tokyo", "Tokyo", "London"][i], "Coffee", Number(r[3].replace(/[$,]/g, "")).toFixed(1)] })), hotCols: [3] }] },
  { caption: "drop_duplicates() removes the repeated row. Then look again: 1160.0 for one coffee is almost certainly a typo. Cleaning is also checking.", tables: [{ title: "clean", columns: ["id", "city", "product", "amount"], rows: messy.map((r, i) => ({ id: "r" + i, cells: [r[0], ["New York", "Tokyo", "Tokyo", "London"][i], "Coffee", Number(r[3].replace(/[$,]/g, "")).toFixed(1)], state: i === 2 ? ("out" as const) : i === 3 ? ("hit" as const) : undefined })) }] },
];

const sRows = sales.slice(0, 12);
export const missingSteps: AnimStep[] = [
  { caption: "Empty cells in a CSV become NaN (\"not a number\"), pandas' marker for missing.", tables: [{ title: "sales", columns: ["sale_id", "amount", "customer_id"], rows: sRows.map((s) => ({ id: s.sale_id, cells: [s.sale_id, fmt(s.amount), fmt(s.customer_id)], state: s.amount === null || s.customer_id === null ? ("hit" as const) : undefined })) }] },
  { caption: "isna().sum() counts the gaps per column: 1 missing amount, 2 missing customers.", tables: [{ title: "sales.isna().sum()", columns: ["column", "missing"], rows: [["sale_id", 0], ["amount", 1], ["customer_id", 2]].map((r) => ({ id: String(r[0]), cells: r, state: r[1] ? ("new" as const) : undefined })) }] },
  { caption: "fillna(0) replaces the missing amount with 0. Only do it if missing really means zero.", tables: [{ title: "sales[\"amount\"].fillna(0)", columns: ["sale_id", "amount"], rows: sRows.map((s) => ({ id: s.sale_id, cells: [s.sale_id, s.amount ?? 0], state: s.amount === null ? ("new" as const) : undefined })) }] },
];

const cities = ["London", "New York", "Tokyo"];
const known = sales.filter((s) => s.amount !== null);
export const groupbySteps: AnimStep[] = [
  { caption: "groupby(\"city\") splits the rows into one group per city.", tables: cities.map((c) => ({ title: `group: ${c}`, columns: ["sale_id", "amount"], rows: known.filter((s) => s.city === c).map((s) => ({ id: s.sale_id, cells: [s.sale_id, s.amount!] })) })) },
  { caption: "[\"amount\"].sum() applies a calculation to each group, and pandas combines the answers into one result. Split, apply, combine.", tables: [{ title: "result", columns: ["city", "amount"], rows: cities.map((c) => ({ id: c, cells: [c, sum(known.filter((s) => s.city === c).map((s) => s.amount!))], state: "new" as const })) }] },
];

const custName = (id: number | null) => customers.find((c) => c.customer_id === id)?.name ?? null;
const custCountry = (id: number | null) => customers.find((c) => c.customer_id === id)?.country ?? null;
export const mergingSteps: AnimStep[] = [
  { caption: "sales knows each sale's customer_id. customers knows names and countries.", tables: [
    { title: "sales", columns: ["sale_id", "amount", "customer_id"], rows: sales.slice(0, 4).map((s) => ({ id: s.sale_id, cells: [s.sale_id, fmt(s.amount), fmt(s.customer_id)] })), hotCols: [2] },
    { title: "customers", columns: ["customer_id", "name", "country"], rows: customers.slice(0, 4).map((c) => ({ id: "c" + c.customer_id, cells: [c.customer_id, c.name, c.country] })), hotCols: [0] },
  ] },
  { caption: "merge(on=\"customer_id\", how=\"left\") matches each sale to its customer and adds their columns. Sale 3 has no customer, so it gets NaN.", tables: [
    { title: "merged", columns: ["sale_id", "amount", "name", "country"], rows: sales.slice(0, 4).map((s) => ({ id: s.sale_id, cells: [s.sale_id, fmt(s.amount), custName(s.customer_id) ?? "NaN", custCountry(s.customer_id) ?? "NaN"], state: s.customer_id === null ? ("hit" as const) : ("new" as const) })) },
  ] },
];

const wide = cities.map((c) => [c, ...["Coffee", "Tea"].map((p) => sum(known.filter((s) => s.city === c && s.product === p).map((s) => s.amount!)))] as (string | number)[]);
export const reshapingSteps: AnimStep[] = [
  { caption: "A long table: one row per city and product. Easy for code to filter and group.", tables: [{ title: "long", columns: ["city", "product", "amount"], rows: ["Coffee", "Tea"].flatMap((p, k) => wide.map((w) => ({ id: `${w[0]}-${p}`, cells: [w[0], p, w[1 + k]] }))) }] },
  { caption: "pivot_table spreads the products across the top: a wide table. Easy for people to read.", tables: [{ title: "wide", columns: ["city", "Coffee", "Tea"], rows: wide.map((w) => ({ id: String(w[0]), cells: w, state: "new" as const })) }] },
  { caption: "melt does the reverse: back to one row per combination. Same numbers, different shape.", tables: [{ title: "long again", columns: ["city", "product", "amount"], rows: ["Coffee", "Tea"].flatMap((p, k) => wide.map((w) => ({ id: `${w[0]}-${p}`, cells: [w[0], p, w[1 + k]], state: "new" as const }))) }] },
];

const weekEnd = (d: string) => { const t = new Date(d + "T00:00:00Z"); const add = (7 - t.getUTCDay()) % 7; t.setUTCDate(t.getUTCDate() + add); return t.toISOString().slice(0, 10); };
const dayName = (d: string) => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date(d + "T00:00:00Z").getUTCDay()];
export const dateSteps: AnimStep[] = [
  { caption: "With parse_dates, sale_date becomes a real date, so pandas knows each one's weekday and week.", tables: [{ title: "sales", columns: ["sale_date", "weekday", "amount"], rows: sales.map((s) => ({ id: s.sale_id, cells: [s.sale_date, dayName(s.sale_date), fmt(s.amount)] })), hotCols: [1] }] },
  { caption: "resample(\"W\") puts each date into its week. Weeks end on Sunday and are labeled with that Sunday.", tables: [{ title: "sales by week", columns: ["sale_date", "week ending", "amount"], rows: sales.map((s) => ({ id: s.sale_id, cells: [s.sale_date, weekEnd(s.sale_date), fmt(s.amount)], state: "new" as const })), hotCols: [1] }] },
  { caption: ".sum() adds up each week: a time series, one value per week.", tables: [{ title: "weekly", columns: ["week ending", "amount"], rows: [...new Set(sales.map((s) => weekEnd(s.sale_date)))].map((w) => ({ id: w, cells: [w, sum(known.filter((s) => weekEnd(s.sale_date) === w).map((s) => s.amount!))], state: "new" as const })) }] },
];

export { days };
