/**
 * Step data for the SQL topics' "Explain with animation". Built from the real datasets so the
 * animations always match what the SQL returns (checked in tests/unit/sql-track-facts.test.ts).
 */
import type { AnimRow, AnimStep } from "../../components/animations/StepAnimation";
import { cities, orders, orderCells, ORDER_COLUMNS, type OrderRow } from "../datasets";

const row = (o: OrderRow, state?: AnimRow["state"]): AnimRow => ({ id: o.order_id, cells: orderCells(o), state });
const all = (state?: (o: OrderRow) => AnimRow["state"]) => orders.map((o) => row(o, state?.(o)));

export const selectSteps: AnimStep[] = [
  { caption: "This is the whole orders table: 4 columns, 8 rows.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: all() }] },
  { caption: "SELECT city, amount: we only ask for two columns. They light up.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: all(), hotCols: [1, 3], dimCols: [0, 2] }] },
  { caption: "The result keeps every row, but only the columns you asked for.", tables: [{ title: "result", columns: ["city", "amount"], rows: orders.map((o) => ({ id: o.order_id, cells: [o.city, o.amount] })) }] },
];

export const whereKept = orders.filter((o) => o.amount > 100);
export const whereSteps: AnimStep[] = [
  { caption: "Start with all 8 orders.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: all() }] },
  { caption: "WHERE amount > 100: the database checks the amount on every row, one by one.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: all(), hotCols: [3] }] },
  { caption: "Rows that pass the test light up. The others fail and fade out.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: all((o) => (o.amount > 100 ? "hit" : "out")), hotCols: [3] }] },
  { caption: `Only the rows that passed are left: ${whereKept.length} orders.`, tables: [{ title: "result", columns: ORDER_COLUMNS, rows: whereKept.map((o) => row(o, "hit")) }] },
];

export const topThree = [...orders].sort((a, b) => b.amount - a.amount).slice(0, 3);
export const orderBySteps: AnimStep[] = [
  { caption: "Rows in a table have no guaranteed order. Here they are as they were saved.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: all() }] },
  { caption: "ORDER BY amount DESC: rows move so the biggest amount is on top.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: [...orders].sort((a, b) => b.amount - a.amount).map((o) => row(o)), hotCols: [3] }] },
  { caption: "LIMIT 3: keep the first 3 rows and drop the rest.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: [...orders].sort((a, b) => b.amount - a.amount).map((o, i) => row(o, i < 3 ? "hit" : "out")), hotCols: [3] }] },
  { caption: "The result: Maya's 3 biggest orders.", tables: [{ title: "result", columns: ORDER_COLUMNS, rows: topThree.map((o) => row(o, "hit")) }] },
];

const totals = (() => {
  const m = new Map<string, number>();
  orders.forEach((o) => m.set(o.city, (m.get(o.city) ?? 0) + o.amount));
  return [...m.entries()].map(([city, total]) => ({ city, total })).sort((a, b) => b.total - a.total);
})();
export const havingKept = totals.filter((t) => t.total > 150);
export const havingSteps: AnimStep[] = [
  { caption: "Start with all 8 orders.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: [...orders].sort((a, b) => a.city.localeCompare(b.city)).map((o) => row(o)) }] },
  { caption: "GROUP BY city with SUM(amount): each city becomes one row with its total.", tables: [{ title: "after GROUP BY", columns: ["city", "total"], rows: totals.map((t) => ({ id: t.city, cells: [t.city, t.total] })), hotCols: [1] }] },
  { caption: "HAVING SUM(amount) > 150: now the database checks each group's total.", tables: [{ title: "after GROUP BY", columns: ["city", "total"], rows: totals.map((t) => ({ id: t.city, cells: [t.city, t.total], state: t.total > 150 ? "hit" : "out" })), hotCols: [1] }] },
  { caption: `Only groups that passed are left: ${havingKept.map((t) => t.city).join(" and ")}.`, tables: [{ title: "result", columns: ["city", "total"], rows: havingKept.map((t) => ({ id: t.city, cells: [t.city, t.total], state: "hit" })) }] },
];

const country = (city: string) => cities.find((c) => c.city === city)?.country ?? null;
const cityRows = cities.map((c) => ({ id: c.city, cells: [c.city, c.country, c.opened] as (string | number)[] }));
export const joinSteps: AnimStep[] = [
  { caption: "Two tables. orders knows the city of each sale. cities knows each city's country.", tables: [
    { title: "orders", columns: ORDER_COLUMNS, rows: all() },
    { title: "cities", columns: ["city", "country", "opened"], rows: cityRows },
  ] },
  { caption: "ON o.city = c.city: the city column is the link. Both tables have it.", tables: [
    { title: "orders", columns: ORDER_COLUMNS, rows: all(), hotCols: [1] },
    { title: "cities", columns: ["city", "country", "opened"], rows: cityRows, hotCols: [0] },
  ] },
  { caption: "For each order, the database finds the matching city and copies its country across.", tables: [
    { title: "orders JOIN cities", columns: ["order_id", "city", "amount", "country"], rows: orders.map((o) => ({ id: o.order_id, cells: [o.order_id, o.city, o.amount, country(o.city)], state: "new" })), hotCols: [3] },
  ] },
  { caption: "With LEFT JOIN from cities, Paris stays too. It has no orders, so its order columns are NULL (empty).", tables: [
    { title: "cities LEFT JOIN orders", columns: ["city", "country", "order_id", "amount"], rows: [
      ...[...orders].sort((a, b) => a.city.localeCompare(b.city) || a.order_id - b.order_id).map((o) => ({ id: o.order_id, cells: [o.city, country(o.city), o.order_id, o.amount] as (string | number | null)[] })),
      { id: "paris", cells: ["Paris", "France", null, null], state: "new" as const },
    ] },
  ] },
];
