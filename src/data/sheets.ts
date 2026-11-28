/** Maya's data laid out as a spreadsheet: orders in A1:D9, cities in F1:G5. */
import type { Grid } from "../lib/sheet";
import { cities, orders } from "./datasets";

export function shopGrid(withCities = false): Grid {
  const g: Grid = { A1: "order_id", B1: "city", C1: "product", D1: "amount" };
  orders.forEach((o, i) => {
    const r = i + 2;
    g[`A${r}`] = o.order_id; g[`B${r}`] = o.city; g[`C${r}`] = o.product; g[`D${r}`] = o.amount;
  });
  if (withCities) {
    g.F1 = "city"; g.G1 = "country";
    cities.forEach((c, i) => { g[`F${i + 2}`] = c.city; g[`G${i + 2}`] = c.country; });
  }
  return g;
}
