/** Every number quoted in the SELECT, WHERE, ORDER BY, HAVING and JOINs lessons, checked with real SQL. */
import { beforeAll, describe, expect, it } from "vitest";
import initSqlJs, { type SqlJsStatic } from "sql.js";
import { createRequire } from "node:module";
import { SHOP_SETUP } from "../../src/data/datasets";
import { runOn } from "../../src/lib/sql";
import { havingKept, topThree, whereKept } from "../../src/data/animations/sql";

let SQL: SqlJsStatic;
const req = createRequire(import.meta.url);
beforeAll(async () => {
  SQL = await initSqlJs({ locateFile: (f: string) => req.resolve(`sql.js/dist/${f}`) });
});
const q = (sql: string) => runOn(SQL, SHOP_SETUP, sql).rows;
const ids = (sql: string) => q(sql).map((r) => r[0]);

describe("SELECT", () => {
  it("keeps every row", () => expect(q("SELECT city FROM orders")).toHaveLength(8));
  it("DISTINCT city gives 3 cities", () => expect(q("SELECT DISTINCT city FROM orders")).toHaveLength(3));
  it("DISTINCT city, product gives 6 pairs", () => expect(q("SELECT DISTINCT city, product FROM orders")).toHaveLength(6));
  it("cents challenge: order 1 is 12000", () => expect(q("SELECT order_id, amount * 100 AS cents FROM orders WHERE order_id = 1")).toEqual([[1, 12000]]));
  it("a missing comma makes an alias", () => expect(runOn(SQL, SHOP_SETUP, "SELECT city amount FROM orders").columns).toEqual(["amount"]));
});

describe("WHERE", () => {
  it("amount > 100 keeps #1 and #5", () => expect(ids("SELECT order_id FROM orders WHERE amount > 100")).toEqual([1, 5]));
  it("animation keeps the same rows", () => expect(whereKept.map((o) => o.order_id)).toEqual([1, 5]));
  it("Tea and not London: #4, #6", () => expect(ids("SELECT order_id FROM orders WHERE product = 'Tea' AND city <> 'London'")).toEqual([4, 6]));
  it("BETWEEN 50 AND 90 matches 5 rows incl. #8 and #4", () => {
    const r = ids("SELECT order_id FROM orders WHERE amount BETWEEN 50 AND 90");
    expect(r).toHaveLength(5);
    expect(r).toEqual(expect.arrayContaining([4, 8]));
  });
  it("NY coffee challenge: #1, #7", () => expect(ids("SELECT order_id FROM orders WHERE city = 'New York' AND product = 'Coffee'")).toEqual([1, 7]));
  it("AND/OR without brackets: 3 rows; with brackets: #5", () => {
    expect(q("SELECT * FROM orders WHERE city = 'Tokyo' OR city = 'London' AND amount > 100")).toHaveLength(3);
    expect(ids("SELECT order_id FROM orders WHERE (city = 'Tokyo' OR city = 'London') AND amount > 100")).toEqual([5]);
  });
  it("Tea over $50: #2, #4", () => expect(ids("SELECT order_id FROM orders WHERE product = 'Tea' AND amount > 50")).toEqual([2, 4]));
  it("NOT IN with NULL returns nothing", () => expect(q("SELECT * FROM orders WHERE city NOT IN ('Paris', NULL)")).toHaveLength(0));
  it("= NULL matches nothing", () => expect(q("SELECT * FROM orders WHERE city = NULL")).toHaveLength(0));
  it("case-sensitive in SQLite", () => expect(q("SELECT * FROM orders WHERE city = 'tokyo'")).toHaveLength(0));
});

describe("ORDER BY & LIMIT", () => {
  it("top 3: #5, #1, #4", () => {
    expect(ids("SELECT order_id FROM orders ORDER BY amount DESC LIMIT 3")).toEqual([5, 1, 4]);
    expect(topThree.map((o) => o.order_id)).toEqual([5, 1, 4]);
  });
  it("page 2: #2, #7, #3", () => expect(ids("SELECT order_id FROM orders ORDER BY amount DESC LIMIT 3 OFFSET 3")).toEqual([2, 7, 3]));
  it("smallest first is #6", () => expect(ids("SELECT order_id FROM orders ORDER BY amount ASC LIMIT 1")).toEqual([6]));
  it("2 smallest Tea: #6, #2", () => expect(ids("SELECT order_id FROM orders WHERE product = 'Tea' ORDER BY amount LIMIT 2")).toEqual([6, 2]));
});

describe("HAVING", () => {
  it("total > 150: London, New York", () => {
    expect(ids("SELECT city FROM orders GROUP BY city HAVING SUM(amount) > 150 ORDER BY SUM(amount) DESC")).toEqual(["London", "New York"]);
    expect(havingKept.map((t) => t.city)).toEqual(["London", "New York"]);
  });
  it("coffee over 100: London 210, New York 190", () => expect(q("SELECT city, SUM(amount) FROM orders WHERE product = 'Coffee' GROUP BY city HAVING SUM(amount) > 100 ORDER BY 2 DESC")).toEqual([["London", 210], ["New York", 190]]));
  it("only Coffee has >= 5 orders", () => expect(q("SELECT product, COUNT(*) FROM orders GROUP BY product HAVING COUNT(*) >= 5")).toEqual([["Coffee", 5]]));
  it("avg > 90: London, New York", () => expect(ids("SELECT city FROM orders GROUP BY city HAVING AVG(amount) > 90 ORDER BY city")).toEqual(["London", "New York"]));
  it("more than 2 orders: London, New York", () => expect(ids("SELECT city FROM orders GROUP BY city HAVING COUNT(*) > 2 ORDER BY city")).toEqual(["London", "New York"]));
  it("predict: amount > 60 then >= 2 orders", () => expect(ids("SELECT city FROM orders WHERE amount > 60 GROUP BY city HAVING COUNT(*) >= 2 ORDER BY city")).toEqual(["London", "New York"]));
  it("HAVING without GROUP BY", () => expect(q("SELECT SUM(amount) FROM orders HAVING SUM(amount) > 500")).toEqual([[670]]));
  it("aggregate in WHERE is an error", () => expect(() => q("SELECT city FROM orders WHERE SUM(amount) > 150 GROUP BY city")).toThrow(/aggregate/));
});

describe("JOINs", () => {
  it("inner join: 8 rows", () => expect(q("SELECT * FROM orders o JOIN cities c ON o.city = c.city")).toHaveLength(8));
  it("left join from cities: 9 rows", () => expect(q("SELECT * FROM cities c LEFT JOIN orders o ON o.city = c.city")).toHaveLength(9));
  it("cross join: 32 rows", () => expect(q("SELECT * FROM orders, cities")).toHaveLength(32));
  it("revenue per country", () => expect(q("SELECT c.country, SUM(o.amount) AS r FROM orders o JOIN cities c ON o.city = c.city GROUP BY c.country ORDER BY r DESC")).toEqual([["UK", 290], ["USA", 280], ["Japan", 100]]));
  it("orders per country challenge", () => expect(q("SELECT c.country, COUNT(*) FROM orders o JOIN cities c ON o.city = c.city GROUP BY c.country ORDER BY 2 DESC, 1 DESC")).toEqual([["USA", 3], ["UK", 3], ["Japan", 2]]));
  it("Paris has no orders: COUNT 0, SUM NULL", () => expect(q("SELECT c.city, COUNT(o.order_id), SUM(o.amount) FROM cities c LEFT JOIN orders o ON o.city = c.city WHERE c.city = 'Paris' GROUP BY c.city")).toEqual([["Paris", 0, null]]));
  it("anti-join finds Paris", () => expect(ids("SELECT c.city FROM cities c LEFT JOIN orders o ON o.city = c.city WHERE o.order_id IS NULL")).toEqual(["Paris"]));
  it("opened >= 2021: UK and Japan", () => expect(q("SELECT c.country, SUM(o.amount) FROM orders o JOIN cities c ON o.city = c.city WHERE c.opened >= 2021 GROUP BY c.country ORDER BY 1")).toEqual([["Japan", 100], ["UK", 290]]));
  it("WHERE on right table drops Paris; ON keeps it", () => {
    expect(ids("SELECT DISTINCT c.city FROM cities c LEFT JOIN orders o ON o.city = c.city WHERE o.product = 'Coffee'")).not.toContain("Paris");
    expect(ids("SELECT DISTINCT c.city FROM cities c LEFT JOIN orders o ON o.city = c.city AND o.product = 'Coffee'")).toContain("Paris");
  });
  it("ambiguous column is an error", () => expect(() => q("SELECT city FROM orders o JOIN cities c ON o.city = c.city")).toThrow(/ambiguous/));
});
