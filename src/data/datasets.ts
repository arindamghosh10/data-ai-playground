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
