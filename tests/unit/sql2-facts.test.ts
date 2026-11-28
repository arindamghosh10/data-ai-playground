/** Checks every query and quoted number in the later SQL topics with real SQL (sql.js / SQLite). */
import { beforeAll, describe, expect, it } from "vitest";
import initSqlJs, { type SqlJsStatic } from "sql.js";
import { createRequire } from "node:module";
import { STORE_SETUP } from "../../src/data/datasets";
import { runOn } from "../../src/lib/sql";
import { SQL2, EVENTS_SETUP } from "../../src/data/sql2";
import { dateSteps } from "../../src/data/animations/sql2";

let SQL: SqlJsStatic;
const req = createRequire(import.meta.url);
beforeAll(async () => {
  SQL = await initSqlJs({ locateFile: (f: string) => req.resolve(`sql.js/dist/${f}`) });
});
const setupFor = (name: string) => (name === "indexes" ? EVENTS_SETUP : STORE_SETUP);
const round = (rows: unknown[][]) => rows.map((r) => r.map((v) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v)));

describe.each(Object.entries(SQL2))("SQL topic %s", (name, t) => {
  it("one explanation per code line, and the editor starts with that code", () => {
    expect(t.start.split("\n")).toHaveLength(t.lines.length);
    expect(t.lines.every((l) => l.why.length > 0)).toBe(true);
  });
  it("starting query runs", () => expect(() => runOn(SQL, setupFor(name), t.start)).not.toThrow());
  it.each(t.patterns.map((p) => [p.name, p.query]))("pattern %s runs (or fails on purpose)", (pname, query) => {
    if (pname === "Rules protect data") expect(() => runOn(SQL, setupFor(name), query)).toThrow(/NOT NULL/);
    else expect(() => runOn(SQL, setupFor(name), query)).not.toThrow();
  });
  it("challenge solution gives the stated answer", () => expect(round(runOn(SQL, setupFor(name), t.challenge.solution).rows)).toEqual(t.challenge.rows));
  it.each(t.facts)("fact: %s", (query, rows) => expect(round(runOn(SQL, setupFor(name), query).rows)).toEqual(rows));
});

describe("CHECK constraint rejects bad prices", () => {
  it("price 0 is refused", () => {
    expect(() => runOn(SQL, "", "CREATE TABLE products (product_id INTEGER PRIMARY KEY, name TEXT NOT NULL, price REAL CHECK (price > 0)); INSERT INTO products VALUES (1, 'Free', 0);")).toThrow(/CHECK/);
  });
});

describe("numbers quoted in lesson text, quizzes and interviews", () => {
  it.each([
    ["SELECT COUNT(*) FROM sales WHERE product = 'Coffee'", [[8]]],
    ["SELECT CASE WHEN amount >= 100 THEN 'big' ELSE 'small' END AS size, COUNT(*) FROM sales GROUP BY size ORDER BY size", [["big", 4], ["small", 8]]],
    ["SELECT COUNT(*) - COUNT(email) FROM customers", [[2]]],
    ["SELECT amount FROM (SELECT amount, DENSE_RANK() OVER (ORDER BY amount DESC) AS r FROM sales WHERE amount IS NOT NULL) WHERE r = 2", [[130]]],
    ["SELECT name FROM customers WHERE signup_date >= date('2026-11-30', '-30 days')", [["Eva"], ["Felix"], ["Grace"]]],
    ["SELECT sale_id FROM sales WHERE amount > (SELECT amount FROM sales)", [[5], [12]]],
    ["SELECT ROUND(100.0 * 420 / 1005, 1)", [[41.8]]],
    ["SELECT SUM(amount) FROM sales WHERE city = 'London' AND sale_date <= '2026-11-17'", [[290]]],
  ] as [string, unknown[][]][])("%s", (query, rows) => expect(round(runOn(SQL, STORE_SETUP, query).rows)).toEqual(rows));
  it("animation week numbers match SQLite's strftime('%W')", () => {
    const sqlWeeks = runOn(SQL, STORE_SETUP, "SELECT strftime('%W', sale_date) FROM sales ORDER BY sale_id").rows.map((r) => r[0]);
    expect(dateSteps[1].tables[0].rows.map((r) => r.cells[3])).toEqual(sqlWeeks);
  });
  it("wrapping the column in a calculation stops the index being used", () => {
    const plan = (q: string) => String(runOn(SQL, EVENTS_SETUP, "CREATE INDEX idx_user ON events(user_id); EXPLAIN QUERY PLAN " + q).rows[0][3]);
    expect(plan("SELECT * FROM events WHERE user_id = 42")).toContain("USING INDEX");
    expect(plan("SELECT * FROM events WHERE user_id + 0 = 42")).toBe("SCAN events");
    expect(String(runOn(SQL, EVENTS_SETUP, "EXPLAIN QUERY PLAN SELECT * FROM events WHERE event_id = 42").rows[0][3])).toContain("PRIMARY KEY");
  });
});
