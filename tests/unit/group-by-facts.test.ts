/**
 * Checks that every number quoted in the GROUP BY lesson is what real SQL returns
 * on the lesson's dataset. If the dataset changes, these tests say which text to update.
 */
import { beforeAll, describe, expect, it } from "vitest";
import initSqlJs, { type SqlJsStatic } from "sql.js";
import { createRequire } from "node:module";
import { ORDERS_SETUP } from "../../src/data/datasets";
import { runOn, friendlyError } from "../../src/lib/sql";
import { groups } from "../../src/components/animations/GroupByAnimation";

let SQL: SqlJsStatic;
const req = createRequire(import.meta.url);
beforeAll(async () => {
  SQL = await initSqlJs({ locateFile: (f) => req.resolve(`sql.js/dist/${f}`) });
});
const q = (sql: string) => runOn(SQL, ORDERS_SETUP, sql).rows;

describe("GROUP BY lesson numbers", () => {
  it("totals per city (playground default)", () => {
    expect(q("SELECT city, SUM(amount) AS total FROM orders GROUP BY city ORDER BY total DESC")).toEqual([["London", 290], ["New York", 280], ["Tokyo", 100]]);
  });
  it("orders per city (quiz 1)", () => {
    expect(q("SELECT city, COUNT(*) FROM orders GROUP BY city ORDER BY city")).toEqual([["London", 3], ["New York", 3], ["Tokyo", 2]]);
  });
  it("grand total without GROUP BY (quiz 2)", () => {
    expect(q("SELECT SUM(amount) FROM orders")).toEqual([[670]]);
  });
  it("cities with more than 2 orders (quiz 3)", () => {
    expect(q("SELECT city FROM orders GROUP BY city HAVING COUNT(*) > 2 ORDER BY city")).toEqual([["London"], ["New York"]]);
  });
  it("average order per product (challenge)", () => {
    expect(q("SELECT product, AVG(amount) FROM orders GROUP BY product ORDER BY product")).toEqual([["Coffee", 92], ["Tea", 70]]);
  });
  it("orders per product (interview: predict the output)", () => {
    expect(q("SELECT product, COUNT(*) FROM orders GROUP BY product ORDER BY product")).toEqual([["Coffee", 5], ["Tea", 3]]);
  });
  it("best product per city (interview: scenario)", () => {
    expect(q("SELECT city, product, SUM(amount) FROM orders WHERE product = 'Coffee' GROUP BY city ORDER BY city")).toEqual([["London", "Coffee", 210], ["New York", "Coffee", 190], ["Tokyo", "Coffee", 60]]);
    expect(q("SELECT city, SUM(amount) FROM orders WHERE product = 'Tea' GROUP BY city ORDER BY city")).toEqual([["London", 80], ["New York", 90], ["Tokyo", 40]]);
  });
  it("HAVING pattern keeps cities above $150", () => {
    expect(q("SELECT city FROM orders GROUP BY city HAVING SUM(amount) > 150 ORDER BY city")).toEqual([["London"], ["New York"]]);
  });
  it("tie-safe top city query runs and returns London", () => {
    expect(q("WITH t AS (SELECT city, SUM(amount) AS total, RANK() OVER (ORDER BY SUM(amount) DESC) AS rnk FROM orders GROUP BY city) SELECT city, total FROM t WHERE rnk = 1")).toEqual([["London", 290]]);
  });
  it("WHERE with SUM is rejected (mistake 2) with a helpful message", () => {
    let msg = "";
    try { q("SELECT city, SUM(amount) FROM orders WHERE SUM(amount) > 150 GROUP BY city"); } catch (e) { msg = (e as Error).message; }
    expect(friendlyError(msg)).toMatch(/HAVING/);
  });
  it("animation totals match SQL", () => {
    expect(groups("SUM").map((g) => [g.city, g.val])).toEqual([["London", 290], ["New York", 280], ["Tokyo", 100]]);
    expect(groups("AVG").map((g) => [g.city, g.val])).toEqual([["London", 96.7], ["New York", 93.3], ["Tokyo", 50]]);
  });
});
