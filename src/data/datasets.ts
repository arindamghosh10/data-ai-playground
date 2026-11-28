/**
 * Small, made-up datasets used in lessons. Each one is plain SQL so the in-browser
 * engine (and the unit tests) can build it. Keep them tiny so results fit on a phone.
 */

export interface OrderRow {
  order_id: number;
  city: string;
  product: string;
  amount: number;
}

/** Maya's coffee chain: one row per sale. Amounts in US dollars. */
export const orders: OrderRow[] = [
  { order_id: 1, city: "New York", product: "Coffee", amount: 120 },
  { order_id: 2, city: "London", product: "Tea", amount: 80 },
  { order_id: 3, city: "Tokyo", product: "Coffee", amount: 60 },
  { order_id: 4, city: "New York", product: "Tea", amount: 90 },
  { order_id: 5, city: "London", product: "Coffee", amount: 160 },
  { order_id: 6, city: "Tokyo", product: "Tea", amount: 40 },
  { order_id: 7, city: "New York", product: "Coffee", amount: 70 },
  { order_id: 8, city: "London", product: "Coffee", amount: 50 },
];

export const ORDERS_SETUP =
  "CREATE TABLE orders (order_id INTEGER, city TEXT, product TEXT, amount INTEGER);\n" +
  orders.map((o) => `INSERT INTO orders VALUES (${o.order_id}, '${o.city}', '${o.product}', ${o.amount});`).join("\n");

export interface CityRow {
  city: string;
  country: string;
  opened: number;
}

/** The cities Maya has shops in (or plans to). Paris has no orders yet, which matters for LEFT JOIN. */
export const cities: CityRow[] = [
  { city: "New York", country: "USA", opened: 2019 },
  { city: "London", country: "UK", opened: 2021 },
  { city: "Tokyo", country: "Japan", opened: 2023 },
  { city: "Paris", country: "France", opened: 2025 },
];

export const CITIES_SETUP =
  "CREATE TABLE cities (city TEXT, country TEXT, opened INTEGER);\n" +
  cities.map((c) => `INSERT INTO cities VALUES ('${c.city}', '${c.country}', ${c.opened});`).join("\n");

/** Both tables, for lessons that join them. */
export const SHOP_SETUP = ORDERS_SETUP + "\n" + CITIES_SETUP;

/** Table rows shaped for <DataTable> and <StepAnimation>. */
export const orderCells = (o: OrderRow) => [o.order_id, o.city, o.product, o.amount] as (string | number)[];
export const ORDER_COLUMNS = ["order_id", "city", "product", "amount"];
