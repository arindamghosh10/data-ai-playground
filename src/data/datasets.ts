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

/** A month of sales with dates and customers, for the later SQL topics. Some values are missing (NULL) on purpose. */
export interface SaleRow { sale_id: number; sale_date: string; city: string; product: string; amount: number | null; customer_id: number | null }
export const sales: SaleRow[] = [
  { sale_id: 1, sale_date: "2026-11-02", city: "New York", product: "Coffee", amount: 120, customer_id: 101 },
  { sale_id: 2, sale_date: "2026-11-02", city: "London", product: "Tea", amount: 80, customer_id: 102 },
  { sale_id: 3, sale_date: "2026-11-03", city: "Tokyo", product: "Coffee", amount: 60, customer_id: null },
  { sale_id: 4, sale_date: "2026-11-09", city: "New York", product: "Tea", amount: 90, customer_id: 103 },
  { sale_id: 5, sale_date: "2026-11-10", city: "London", product: "Coffee", amount: 160, customer_id: 102 },
  { sale_id: 6, sale_date: "2026-11-10", city: "Tokyo", product: "Tea", amount: 40, customer_id: 104 },
  { sale_id: 7, sale_date: "2026-11-16", city: "New York", product: "Coffee", amount: 70, customer_id: 101 },
  { sale_id: 8, sale_date: "2026-11-17", city: "London", product: "Coffee", amount: 50, customer_id: null },
  { sale_id: 9, sale_date: "2026-11-23", city: "New York", product: "Coffee", amount: 110, customer_id: 105 },
  { sale_id: 10, sale_date: "2026-11-24", city: "London", product: "Tea", amount: null, customer_id: 102 },
  { sale_id: 11, sale_date: "2026-11-24", city: "Tokyo", product: "Coffee", amount: 95, customer_id: 104 },
  { sale_id: 12, sale_date: "2026-11-30", city: "London", product: "Coffee", amount: 130, customer_id: 106 },
];

export interface CustomerRow { customer_id: number; name: string; email: string | null; country: string; signup_date: string }
export const customers: CustomerRow[] = [
  { customer_id: 101, name: "Ana", email: "ana@example.com", country: "USA", signup_date: "2026-01-15" },
  { customer_id: 102, name: "Ben", email: null, country: "UK", signup_date: "2026-03-02" },
  { customer_id: 103, name: "Chloe", email: "chloe@example.com", country: "USA", signup_date: "2026-06-20" },
  { customer_id: 104, name: "Daiki", email: "daiki@example.com", country: "Japan", signup_date: "2026-08-11" },
  { customer_id: 105, name: "Eva", email: null, country: "USA", signup_date: "2026-11-01" },
  { customer_id: 106, name: "Felix", email: "felix@example.com", country: "UK", signup_date: "2026-11-20" },
  { customer_id: 107, name: "Grace", email: "grace@example.com", country: "Japan", signup_date: "2026-11-25" },
];

const sqlVal = (v: string | number | null) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${v}'`);
export const SALES_COLUMNS = ["sale_id", "sale_date", "city", "product", "amount", "customer_id"];
export const CUSTOMER_COLUMNS = ["customer_id", "name", "email", "country", "signup_date"];
export const saleCells = (s: SaleRow) => SALES_COLUMNS.map((c) => (s as unknown as Record<string, string | number | null>)[c]);
export const customerCells = (c: CustomerRow) => CUSTOMER_COLUMNS.map((k) => (c as unknown as Record<string, string | number | null>)[k]);

/** The sales and customers tables (dates stored as ISO text, which is how SQLite keeps them). */
export const STORE_SETUP =
  "CREATE TABLE sales (sale_id INTEGER PRIMARY KEY, sale_date TEXT, city TEXT, product TEXT, amount INTEGER, customer_id INTEGER);\n" +
  sales.map((s) => `INSERT INTO sales VALUES (${SALES_COLUMNS.map((c) => sqlVal((s as unknown as Record<string, string | number | null>)[c])).join(", ")});`).join("\n") +
  "\nCREATE TABLE customers (customer_id INTEGER PRIMARY KEY, name TEXT, email TEXT, country TEXT, signup_date TEXT);\n" +
  customers.map((c) => `INSERT INTO customers VALUES (${CUSTOMER_COLUMNS.map((k) => sqlVal((c as unknown as Record<string, string | number | null>)[k])).join(", ")});`).join("\n");
