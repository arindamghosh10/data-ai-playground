/** Small files available to Python lessons at /data/… (written into Python's virtual disk). */
import { cities, customers, orders, sales, SALES_COLUMNS, CUSTOMER_COLUMNS } from "./datasets";

export const ORDERS_CSV = ["order_id,city,product,amount", ...orders.map((o) => `${o.order_id},${o.city},${o.product},${o.amount}`)].join("\n") + "\n";

/** A saved response from a (made-up) weather API, so the API lesson works offline. */
export const WEATHER_JSON = JSON.stringify({
  city: "London",
  units: "celsius",
  daily: [
    { date: "2026-11-27", max_c: 11, rain_mm: 2.5 },
    { date: "2026-11-28", max_c: 9, rain_mm: 0 },
    { date: "2026-11-29", max_c: 12, rain_mm: 6.1 },
  ],
}, null, 2);

const csv = (cols: string[], rows: Record<string, string | number | null>[]) =>
  [cols.join(","), ...rows.map((r) => cols.map((c) => (r[c] === null ? "" : String(r[c]))).join(","))].join("\n") + "\n";

export const SALES_CSV = csv(SALES_COLUMNS, sales as unknown as Record<string, string | number | null>[]);
export const CUSTOMERS_CSV = csv(CUSTOMER_COLUMNS, customers as unknown as Record<string, string | number | null>[]);

/** A deliberately messy export for the cleaning lesson: spaces, mixed case, "$" amounts, a duplicate, gaps. */
export const MESSY_CSV = [
  "order_id,city,product,amount,order_date",
  "1, new york ,coffee,$120.00,2026-11-02",
  "2,London,Tea,80,2026-11-02",
  "3,TOKYO,Coffee,60,2026-11-03",
  "3,TOKYO,Coffee,60,2026-11-03",
  "4,New York,tea,90,2026-11-09",
  '5,london,Coffee,"$1,160.00",2026-11-10',
  "6,Tokyo,Tea,,2026-11-10",
  "7,New York ,coffee,70,not recorded",
].join("\n") + "\n";

export const FILES: Record<string, string> = {
  "/data/orders.csv": ORDERS_CSV,
  "/data/cities.json": JSON.stringify(cities, null, 2),
  "/data/weather.json": WEATHER_JSON,
  "/data/sales.csv": SALES_CSV,
  "/data/customers.csv": CUSTOMERS_CSV,
  "/data/messy_orders.csv": MESSY_CSV,
};
