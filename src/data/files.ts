/** Small files available to Python lessons at /data/… (written into Python's virtual disk). */
import { cities, orders } from "./datasets";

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

export const FILES: Record<string, string> = {
  "/data/orders.csv": ORDERS_CSV,
  "/data/cities.json": JSON.stringify(cities, null, 2),
  "/data/weather.json": WEATHER_JSON,
};
