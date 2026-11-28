/** Step data for the Spreadsheets track's "Explain with animation". Built from the real data. */
import type { AnimRow, AnimStep } from "../../components/animations/StepAnimation";
import { cities, orders } from "../datasets";
import { pivot } from "../../lib/pivot";

const COLS = ["row", "A: order_id", "B: city", "C: product", "D: amount"];
const sheetRow = (i: number, state?: AnimRow["state"]): AnimRow => {
  const o = orders[i];
  return { id: o.order_id, cells: [i + 2, o.order_id, o.city, o.product, o.amount], state };
};
const sheet = (state?: (i: number) => AnimRow["state"]) => orders.map((_, i) => sheetRow(i, state?.(i)));
const total = orders.reduce((a, o) => a + o.amount, 0);

export const formulaSteps: AnimStep[] = [
  { caption: "Maya's sales in a spreadsheet. Every cell has an address: column letter + row number. The first amount is in D2.", tables: [{ title: "Sheet1", columns: COLS, rows: sheet(), hotCols: [4] }] },
  { caption: "Type =SUM(D2:D9) in an empty cell. D2:D9 means \"every cell from D2 down to D9\".", tables: [{ title: "Sheet1", columns: COLS, rows: sheet(() => "hit"), hotCols: [4] }] },
  { caption: `The spreadsheet adds those 8 cells and shows the answer: ${total}. The cell keeps the formula, so if any amount changes, the total updates by itself.`, tables: [{ title: "Sheet1", columns: COLS, rows: [...sheet(), { id: "sum", cells: [10, "", "", "Total", total], state: "new" }], hotCols: [4] }] },
  { caption: "Formulas can use any cells. In E2, =D2*0.1 works out a 10% tip. Copy it down and each row points at its own amount: E3 becomes =D3*0.1.", tables: [{ title: "Sheet1", columns: ["row", "D: amount", "E: tip", "formula in E"], rows: orders.slice(0, 4).map((o, i) => ({ id: o.order_id, cells: [i + 2, o.amount, Math.round(o.amount * 0.1 * 10) / 10, `=D${i + 2}*0.1`], state: "new" as const })), hotCols: [3] }] },
];

const byAmount = [...orders.keys()].sort((a, b) => orders[b].amount - orders[a].amount);
export const sortFilterSteps: AnimStep[] = [
  { caption: "The sales, in the order they were typed in.", tables: [{ title: "Sheet1", columns: COLS, rows: sheet() }] },
  { caption: "Sort by amount, largest first. Whole rows move together, so each sale keeps its city and product.", tables: [{ title: "Sheet1", columns: COLS, rows: byAmount.map((i) => sheetRow(i)), hotCols: [4] }] },
  { caption: "Filter: city = London. Rows that don't match are hidden, not deleted.", tables: [{ title: "Sheet1", columns: COLS, rows: byAmount.map((i) => sheetRow(i, orders[i].city === "London" ? "hit" : "out")), hotCols: [2] }] },
  { caption: "What's left: London's 3 sales, biggest first. Clear the filter and the other rows come back.", tables: [{ title: "Sheet1 (filtered)", columns: COLS, rows: byAmount.filter((i) => orders[i].city === "London").map((i) => sheetRow(i, "hit")) }] },
];

const pv = pivot(orders, "city", "product", "Sum");
export const pivotSteps: AnimStep[] = [
  { caption: "8 sales. Maya wants totals by city and by product.", tables: [{ title: "Sheet1", columns: COLS, rows: sheet() }] },
  { caption: "A pivot table first groups the rows: all London sales together, all New York sales together…", tables: [{ title: "Sheet1", columns: COLS, rows: [...orders.keys()].sort((a, b) => orders[a].city.localeCompare(orders[b].city) || orders[a].product.localeCompare(orders[b].product)).map((i) => sheetRow(i)), hotCols: [2] }] },
  { caption: "…then adds up each group. Cities become rows, products become columns, and every cell is a total.", tables: [{ title: "Pivot table: Sum of amount", columns: ["city", "Coffee", "Tea", "Grand total"], rows: [
    ...pv.rowKeys.map((r) => ({ id: r, cells: [r, pv.cell(r, "Coffee") ?? 0, pv.cell(r, "Tea") ?? 0, pv.rowTotal(r)], state: "new" as const })),
    { id: "gt", cells: ["Grand total", pv.colTotal("Coffee"), pv.colTotal("Tea"), pv.grand] },
  ] }] },
];

const country = (city: string) => cities.find((c) => c.city === city)!.country;
const cityRows = (hit?: string) => cities.map((c) => ({ id: c.city, cells: [c.city, c.country] as (string | number)[], state: hit ? (c.city === hit ? ("hit" as const) : ("dim" as const)) : undefined }));
export const lookupSteps: AnimStep[] = [
  { caption: "Two lists. The sales know the city. A second list knows each city's country.", tables: [
    { title: "sales (A:D)", columns: ["row", "B: city", "D: amount"], rows: orders.slice(0, 4).map((o, i) => ({ id: o.order_id, cells: [i + 2, o.city, o.amount] })) },
    { title: "cities (F:G)", columns: ["F: city", "G: country"], rows: cityRows() },
  ] },
  { caption: "=XLOOKUP(B3, F2:F5, G2:G5) means: take the city in B3 (London), find it in F2:F5…", tables: [
    { title: "sales (A:D)", columns: ["row", "B: city", "D: amount"], rows: orders.slice(0, 4).map((o, i) => ({ id: o.order_id, cells: [i + 2, o.city, o.amount], state: i === 1 ? ("hit" as const) : undefined })) },
    { title: "cities (F:G)", columns: ["F: city", "G: country"], rows: cityRows("London"), hotCols: [0] },
  ] },
  { caption: "…and return the value from the same row of G2:G5: UK.", tables: [
    { title: "cities (F:G)", columns: ["F: city", "G: country"], rows: cityRows("London"), hotCols: [1] },
  ] },
  { caption: "Copy the formula down and every sale gets its country.", tables: [
    { title: "sales with country", columns: ["row", "B: city", "D: amount", "E: country"], rows: orders.slice(0, 4).map((o, i) => ({ id: o.order_id, cells: [i + 2, o.city, o.amount, country(o.city)], state: "new" as const })), hotCols: [3] },
  ] },
];

const revenue = pv.rowKeys.map((r) => ({ city: r, v: pv.rowTotal(r) })).sort((a, b) => b.v - a.v);
const bar = (v: number) => "▇".repeat(Math.round(v / 20));
export const chartSteps: AnimStep[] = [
  { caption: "Numbers in a table: you have to read each one and compare them in your head.", tables: [{ title: "revenue by city", columns: ["city", "revenue ($)"], rows: revenue.map((r) => ({ id: r.city, cells: [r.city, r.v] })) }] },
  { caption: "A chart turns each number into a shape. In a bar chart, longer bar = bigger number.", tables: [{ title: "revenue by city", columns: ["city", "revenue ($)", "bar"], rows: revenue.map((r) => ({ id: r.city, cells: [r.city, r.v, bar(r.v)], state: "new" as const })), hotCols: [2] }] },
  { caption: "Now the answer is visible at a glance: Tokyo sells far less than the other two. That's the whole point of a chart.", tables: [{ title: "revenue by city", columns: ["city", "bar"], rows: revenue.map((r) => ({ id: r.city, cells: [r.city, bar(r.v)], state: r.city === "Tokyo" ? ("hit" as const) : undefined })) }] },
];
