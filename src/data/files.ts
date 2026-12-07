/** Small files available to Python lessons at /data/… (written into Python's virtual disk). */
import { COFFEE_ORDERS, LONDON_DAYS } from "../lib/statdata";
import { CORPUS_TEXT, EVAL_ROWS, FAQ, RAW_OUTPUTS, SAVED_RESPONSE, SUPPORT_REPLIES, TICKETS, USAGE_LOG } from "../lib/llmdata";
import { MEMBERS, STORE_DAYS } from "../lib/mldata";
import { AGENT_PY, AGENT_TESTS, AGENT_TRIALS, CAFE_TOOLS_PY, CHAT, PLAN, ROUTER_TICKETS, STAND_IN_PY } from "../lib/agentdata";
import { BASKETS, ICED, TASTE } from "../lib/dldata";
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

/** CSV with standard quoting, for text that contains commas or quotes. */
const quotedCsv = (rows: Record<string, string | number>[]) => {
  const q = (v: string | number) => (typeof v === "string" && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : String(v));
  const cols = Object.keys(rows[0]);
  return [cols.join(","), ...rows.map((r) => cols.map((c) => q(r[c])).join(","))].join("\n") + "\n";
};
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

/** Statistics track: 600 orders (the "population") and 30 London days. */
export const COFFEE_ORDERS_CSV = csv(["order_id", "city", "amount", "wait_min"], COFFEE_ORDERS as unknown as Record<string, number | string>[]);
export const LONDON_DAYS_CSV = csv(["day", "temp_c", "hot_drinks", "iced_drinks", "park_visitors"], LONDON_DAYS as unknown as Record<string, number>[]);

/** Machine learning track: 360 loyalty-app members and 240 store days. */
export const MEMBERS_CSV = csv(["member_id", "city", "visits", "avg_spend", "days_since_visit", "app_user", "tenure_months", "churned"], MEMBERS as unknown as Record<string, number | string>[]);
export const STORE_DAYS_CSV = csv(["day", "weekday", "temp_c", "rain_mm", "promo", "cups"], STORE_DAYS as unknown as Record<string, number>[]);

export const ICED_CSV = csv(["customer", "temp_c", "sun_hours", "iced"], ICED as unknown as Record<string, number>[]);
export const TASTE_CSV = csv(["tasting", "strength", "sweetness", "liked"], TASTE as unknown as Record<string, number>[]);
export const BASKETS_CSV = csv(["basket", "item"], BASKETS as unknown as Record<string, number | string>[]);

export const FILES: Record<string, string> = {
  "/data/orders.csv": ORDERS_CSV,
  "/data/cities.json": JSON.stringify(cities, null, 2),
  "/data/weather.json": WEATHER_JSON,
  "/data/sales.csv": SALES_CSV,
  "/data/customers.csv": CUSTOMERS_CSV,
  "/data/messy_orders.csv": MESSY_CSV,
  "/data/coffee_orders.csv": COFFEE_ORDERS_CSV,
  "/data/london_days.csv": LONDON_DAYS_CSV,
  "/data/members.csv": MEMBERS_CSV,
  "/data/store_days.csv": STORE_DAYS_CSV,
  "/data/iced.csv": ICED_CSV,
  "/data/taste.csv": TASTE_CSV,
  "/data/baskets.csv": BASKETS_CSV,
  "/data/cafe_text.txt": CORPUS_TEXT,
  "/data/api_response.json": JSON.stringify(SAVED_RESPONSE, null, 2),
  "/data/raw_outputs.json": JSON.stringify(RAW_OUTPUTS, null, 2),
  "/data/faq.json": JSON.stringify(FAQ, null, 2),
  "/data/support_replies.csv": quotedCsv(SUPPORT_REPLIES),
  "/data/eval_answers.csv": quotedCsv(EVAL_ROWS),
  "/data/usage_log.csv": quotedCsv(USAGE_LOG),
  "/data/tickets.json": JSON.stringify(TICKETS, null, 2),
  "/data/cafe_tools.py": CAFE_TOOLS_PY,
  "/data/stand_in.py": STAND_IN_PY,
  "/data/agent.py": AGENT_PY,
  "/data/chat.json": JSON.stringify(CHAT, null, 2),
  "/data/plan.json": JSON.stringify(PLAN, null, 2),
  "/data/agent_tickets.json": JSON.stringify(ROUTER_TICKETS, null, 2),
  "/data/agent_tests.json": JSON.stringify(AGENT_TESTS, null, 2),
  "/data/agent_trials.csv": csv(["task", "trial", "success", "steps", "tokens"], AGENT_TRIALS as unknown as Record<string, number>[]),
};
