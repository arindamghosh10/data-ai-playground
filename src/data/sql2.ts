/**
 * Queries for the later SQL topics (on the `sales` and `customers` tables). Every number a lesson
 * quotes is listed in `facts` and checked with real SQL in tests/unit/sql2-facts.test.ts.
 */
type Cell = string | number | null;
export interface Pattern { name: string; why: string; query: string }
export interface SqlTopic {
  lines: { code: string; why: string }[];
  start: string;
  hint: string;
  challenge: { text: string; solution: string; rows: Cell[][] };
  patterns: Pattern[];
  facts: [string, Cell[][]][];
}
const q = (lines: SqlTopic["lines"]) => lines.map((l) => l.code).join("\n");

// ---------- NULLs ----------
const nullLines = [
  { code: "SELECT COUNT(*)       AS all_rows,", why: "COUNT(*) counts every row, whatever is in it: 12." },
  { code: "       COUNT(amount)  AS with_amount,", why: "COUNT(column) skips NULLs. One amount is missing, so 11." },
  { code: "       SUM(amount)    AS total,", why: "SUM adds the values it has and ignores the NULL." },
  { code: "       AVG(amount)    AS average", why: "AVG divides by the 11 known amounts, not by 12." },
  { code: "FROM sales;", why: "The month of sales, which has one missing amount and two missing customers." },
];
export const nulls: SqlTopic = {
  lines: nullLines,
  start: q(nullLines),
  hint: "Find the row with no amount: SELECT * FROM sales WHERE amount IS NULL;",
  challenge: { text: "list the names of customers with no email. (Answer: Ben and Eva.)", solution: "SELECT name FROM customers WHERE email IS NULL;", rows: [["Ben"], ["Eva"]] },
  patterns: [
    { name: "Find missing", why: "IS NULL finds missing values. = NULL never matches anything.", query: "SELECT sale_id, city, amount\nFROM sales\nWHERE amount IS NULL;" },
    { name: "Fill in (COALESCE)", why: "COALESCE returns the first value that isn't NULL: here, 0 instead of NULL.", query: "SELECT sale_id, amount,\n       COALESCE(amount, 0) AS amount_or_zero\nFROM sales\nWHERE sale_id IN (9, 10);" },
    { name: "Walk-in sales", why: "Sales with no customer (paid by people who didn't sign up).", query: "SELECT sale_id, city, amount\nFROM sales\nWHERE customer_id IS NULL;" },
    { name: "NULL changes averages", why: "Skipping the NULL gives one average; counting it as 0 gives another. Know which one you mean.", query: "SELECT ROUND(AVG(amount), 2)              AS skip_missing,\n       ROUND(AVG(COALESCE(amount, 0)), 2) AS missing_as_zero\nFROM sales;" },
  ],
  facts: [
    ["SELECT COUNT(*), COUNT(amount), COUNT(customer_id), SUM(amount) FROM sales", [[12, 11, 10, 1005]]],
    ["SELECT ROUND(AVG(amount), 2), ROUND(AVG(COALESCE(amount, 0)), 2) FROM sales", [[91.36, 83.75]]],
    ["SELECT COUNT(*) FROM sales WHERE amount = NULL", [[0]]],
    ["SELECT sale_id FROM sales WHERE amount IS NULL", [[10]]],
    ["SELECT sale_id FROM sales WHERE customer_id IS NULL", [[3], [8]]],
    ["SELECT COUNT(*) FROM sales WHERE amount <> 100", [[11]]],
    ["SELECT NULL = NULL, NULL IS NULL, 1 + NULL", [[null, 1, null]]],
  ],
};

// ---------- CASE WHEN ----------
const caseLines = [
  { code: "SELECT sale_id, amount,", why: "Show each sale's id and amount." },
  { code: "       CASE", why: "Start a CASE: a list of tests, checked from top to bottom." },
  { code: "         WHEN amount >= 100 THEN 'big'", why: "The first test that's true wins. 100 or more: big." },
  { code: "         WHEN amount >= 60  THEN 'medium'", why: "Only checked if the line above was false." },
  { code: "         WHEN amount IS NULL THEN 'unknown'", why: "Handle missing values on purpose, or they'd fall to ELSE." },
  { code: "         ELSE 'small'", why: "Everything that matched nothing above." },
  { code: "       END AS size", why: "END closes the CASE; AS names the new column." },
  { code: "FROM sales;", why: "Read the sales table." },
];
export const caseWhen: SqlTopic = {
  lines: caseLines,
  start: q(caseLines),
  hint: "Add a second CASE column, for example: CASE WHEN product = 'Tea' THEN 1 ELSE 0 END AS is_tea",
  challenge: { text: "count how many sales are in each size group. (Answer: medium 5, big 4, small 2, unknown 1.)", solution: "SELECT CASE WHEN amount >= 100 THEN 'big' WHEN amount >= 60 THEN 'medium' WHEN amount IS NULL THEN 'unknown' ELSE 'small' END AS size, COUNT(*) FROM sales GROUP BY size ORDER BY COUNT(*) DESC;", rows: [["medium", 5], ["big", 4], ["small", 2], ["unknown", 1]] },
  patterns: [
    { name: "Count per group", why: "Group by the label you just made.", query: "SELECT CASE WHEN amount >= 100 THEN 'big'\n            WHEN amount >= 60  THEN 'medium'\n            WHEN amount IS NULL THEN 'unknown'\n            ELSE 'small' END AS size,\n       COUNT(*) AS sales\nFROM sales\nGROUP BY size\nORDER BY sales DESC;" },
    { name: "Columns per product", why: "SUM + CASE turns rows into columns, like a pivot table.", query: "SELECT city,\n       SUM(CASE WHEN product = 'Coffee' THEN amount ELSE 0 END) AS coffee,\n       SUM(CASE WHEN product = 'Tea'    THEN amount ELSE 0 END) AS tea\nFROM sales\nGROUP BY city;" },
    { name: "Clean up values", why: "Map codes or messy values to clean labels.", query: "SELECT name,\n       CASE country WHEN 'USA' THEN 'Americas'\n                    WHEN 'UK'  THEN 'Europe'\n                    ELSE 'Asia' END AS region\nFROM customers;" },
    { name: "Share of rows", why: "AVG of a 1/0 CASE gives a share: the fraction of sales that are coffee.", query: "SELECT ROUND(AVG(CASE WHEN product = 'Coffee' THEN 1.0 ELSE 0 END), 2)\n       AS coffee_share\nFROM sales;" },
  ],
  facts: [
    ["SELECT city, SUM(CASE WHEN product = 'Coffee' THEN amount ELSE 0 END), SUM(CASE WHEN product = 'Tea' THEN amount ELSE 0 END) FROM sales GROUP BY city ORDER BY city", [["London", 340, 80], ["New York", 300, 90], ["Tokyo", 155, 40]]],
    ["SELECT ROUND(AVG(CASE WHEN product = 'Coffee' THEN 1.0 ELSE 0 END), 2) FROM sales", [[0.67]]],
    ["SELECT CASE WHEN 120 >= 60 THEN 'medium' WHEN 120 >= 100 THEN 'big' END", [["medium"]]],
  ],
};

// ---------- Dates & times ----------
const dateLines = [
  { code: "SELECT strftime('%W', sale_date) AS week,", why: "strftime pulls a part out of a date. %W is the week number of the year." },
  { code: "       MIN(sale_date)  AS first_day,", why: "Dates stored as YYYY-MM-DD sort correctly, so MIN gives the earliest." },
  { code: "       SUM(amount)     AS revenue", why: "Total sales in that week." },
  { code: "FROM sales", why: "The month of sales." },
  { code: "GROUP BY week", why: "One row per week." },
  { code: "ORDER BY week;", why: "In time order." },
];
export const dates: SqlTopic = {
  lines: dateLines,
  start: q(dateLines),
  hint: "Try strftime('%Y-%m', sale_date) for months, or date(sale_date, '+7 days') to move a date.",
  challenge: { text: "list customers who signed up on or after 1 November 2026. (Answer: Eva, Felix, Grace.)", solution: "SELECT name FROM customers WHERE signup_date >= '2026-11-01';", rows: [["Eva"], ["Felix"], ["Grace"]] },
  patterns: [
    { name: "A date range", why: "With ISO dates (YYYY-MM-DD), normal comparisons work.", query: "SELECT sale_id, sale_date, amount\nFROM sales\nWHERE sale_date BETWEEN '2026-11-09' AND '2026-11-17';" },
    { name: "Per month", why: "Cut the date down to year and month, then group.", query: "SELECT strftime('%Y-%m', sale_date) AS month,\n       COUNT(*) AS sales, SUM(amount) AS revenue\nFROM sales\nGROUP BY month;" },
    { name: "Add days", why: "date() moves a date forward or back.", query: "SELECT sale_date,\n       date(sale_date, '+7 days')  AS one_week_later,\n       date(sale_date, '-1 month') AS one_month_before\nFROM sales\nWHERE sale_id = 1;" },
    { name: "Days between", why: "julianday turns a date into a day number, so you can subtract.", query: "SELECT name, signup_date,\n       julianday('2026-11-30') - julianday(signup_date) AS days_as_customer\nFROM customers\nORDER BY days_as_customer DESC;" },
  ],
  facts: [
    ["SELECT strftime('%W', sale_date) AS week, SUM(amount) FROM sales GROUP BY week ORDER BY week", [["44", 260], ["45", 290], ["46", 120], ["47", 205], ["48", 130]]],
    ["SELECT strftime('%Y-%m', sale_date), COUNT(*), SUM(amount) FROM sales GROUP BY 1", [["2026-11", 12, 1005]]],
    ["SELECT date('2026-11-02', '+7 days'), julianday('2026-11-30') - julianday('2026-11-02')", [["2026-11-09", 28]]],
    ["SELECT sale_id FROM sales WHERE sale_date BETWEEN '2026-11-09' AND '2026-11-17'", [[4], [5], [6], [7], [8]]],
    ["SELECT julianday('2026-11-30') - julianday(signup_date) FROM customers WHERE name = 'Felix'", [[10]]],
    ["SELECT '9/30/2026' > '10/01/2026'", [[1]]],
  ],
};

// ---------- Subqueries ----------
const subLines = [
  { code: "SELECT sale_id, city, amount", why: "The outer query: show these columns." },
  { code: "FROM sales", why: "From the sales table." },
  { code: "WHERE amount > (", why: "Compare each amount with a number we don't know yet…" },
  { code: "  SELECT AVG(amount) FROM sales", why: "…which this inner query works out first: the average sale, about 91.36." },
  { code: ")", why: "The subquery ends." },
  { code: "ORDER BY amount DESC;", why: "Biggest first." },
];
export const subqueries: SqlTopic = {
  lines: subLines,
  start: q(subLines),
  hint: "Change > to < to see the sales below average.",
  challenge: { text: "find customers who have never bought anything. (Answer: Grace.)", solution: "SELECT name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM sales s WHERE s.customer_id = c.customer_id);", rows: [["Grace"]] },
  patterns: [
    { name: "IN a list", why: "The inner query makes a list; the outer query keeps rows in it.", query: "SELECT name, country\nFROM customers\nWHERE customer_id IN (\n  SELECT customer_id FROM sales WHERE city = 'London'\n);" },
    { name: "Never bought", why: "NOT EXISTS finds rows with no match. Safer than NOT IN (see Mistakes).", query: "SELECT name\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM sales s WHERE s.customer_id = c.customer_id\n);" },
    { name: "From a subquery", why: "A subquery in FROM acts as a temporary table.", query: "SELECT city, MAX(total) AS best_customer_spend\nFROM (\n  SELECT city, customer_id, SUM(amount) AS total\n  FROM sales\n  WHERE customer_id IS NOT NULL\n  GROUP BY city, customer_id\n)\nGROUP BY city;" },
    { name: "A number per row", why: "A subquery in SELECT can add one value to every row.", query: "SELECT sale_id, amount,\n       (SELECT MAX(amount) FROM sales) AS top_sale\nFROM sales\nWHERE city = 'Tokyo';" },
  ],
  facts: [
    ["SELECT ROUND(AVG(amount), 2) FROM sales", [[91.36]]],
    ["SELECT sale_id FROM sales WHERE amount > (SELECT AVG(amount) FROM sales) ORDER BY amount DESC", [[5], [12], [1], [9], [11]]],
    ["SELECT name FROM customers WHERE customer_id NOT IN (SELECT customer_id FROM sales)", []],
    ["SELECT name FROM customers WHERE customer_id NOT IN (SELECT customer_id FROM sales WHERE customer_id IS NOT NULL)", [["Grace"]]],
    ["SELECT name FROM customers WHERE customer_id IN (SELECT customer_id FROM sales WHERE city = 'London') ORDER BY name", [["Ben"], ["Felix"]]],
    ["SELECT city, MAX(total) FROM (SELECT city, customer_id, SUM(amount) AS total FROM sales WHERE customer_id IS NOT NULL GROUP BY city, customer_id) GROUP BY city ORDER BY city", [["London", 240], ["New York", 190], ["Tokyo", 135]]],
  ],
};

// ---------- CTEs ----------
const cteLines = [
  { code: "WITH city_totals AS (", why: "WITH names a temporary result. Here it's called city_totals." },
  { code: "  SELECT city, SUM(amount) AS total", why: "Step 1: total sales per city…" },
  { code: "  FROM sales", why: "…from the sales table…" },
  { code: "  GROUP BY city", why: "…one row per city." },
  { code: ")", why: "The named step ends. Nothing is shown yet." },
  { code: "SELECT city, total", why: "Step 2: use city_totals like a normal table." },
  { code: "FROM city_totals", why: "Read from the named step." },
  { code: "WHERE total > 300", why: "Keep cities over $300." },
  { code: "ORDER BY total DESC;", why: "Biggest first." },
];
export const ctes: SqlTopic = {
  lines: cteLines,
  start: q(cteLines),
  hint: "Add a second step: WITH a AS (…), b AS (SELECT … FROM a) SELECT … FROM b;",
  challenge: { text: "using a CTE of spend per customer, list customers who spent more than the average customer. (Answer: Ben 240, Ana 190.)", solution: "WITH spend AS (SELECT customer_id, SUM(amount) AS total FROM sales WHERE customer_id IS NOT NULL GROUP BY customer_id) SELECT c.name, s.total FROM spend s JOIN customers c ON c.customer_id = s.customer_id WHERE s.total > (SELECT AVG(total) FROM spend) ORDER BY s.total DESC;", rows: [["Ben", 240], ["Ana", 190]] },
  patterns: [
    { name: "Share of total", why: "Use the named step twice: once for each row, once for the grand total.", query: "WITH city_totals AS (\n  SELECT city, SUM(amount) AS total FROM sales GROUP BY city\n)\nSELECT city, total,\n       ROUND(100.0 * total / (SELECT SUM(total) FROM city_totals), 1) AS pct\nFROM city_totals\nORDER BY total DESC;" },
    { name: "Several steps", why: "Each step reads the one before. Easier to read than nested subqueries.", query: "WITH spend AS (\n  SELECT customer_id, SUM(amount) AS total\n  FROM sales WHERE customer_id IS NOT NULL\n  GROUP BY customer_id\n),\nnamed AS (\n  SELECT c.name, c.country, s.total\n  FROM spend s JOIN customers c ON c.customer_id = s.customer_id\n)\nSELECT country, SUM(total) AS revenue\nFROM named\nGROUP BY country\nORDER BY revenue DESC;" },
    { name: "Week over week", why: "A CTE plus LAG (from window functions) compares each week with the one before.", query: "WITH weekly AS (\n  SELECT strftime('%W', sale_date) AS week, SUM(amount) AS total\n  FROM sales GROUP BY week\n)\nSELECT week, total,\n       total - LAG(total) OVER (ORDER BY week) AS change\nFROM weekly;" },
  ],
  facts: [
    ["WITH city_totals AS (SELECT city, SUM(amount) AS total FROM sales GROUP BY city) SELECT city, total FROM city_totals WHERE total > 300 ORDER BY total DESC", [["London", 420], ["New York", 390]]],
    ["WITH city_totals AS (SELECT city, SUM(amount) AS total FROM sales GROUP BY city) SELECT city, ROUND(100.0 * total / (SELECT SUM(total) FROM city_totals), 1) FROM city_totals ORDER BY total DESC", [["London", 41.8], ["New York", 38.8], ["Tokyo", 19.4]]],
    ["WITH spend AS (SELECT customer_id, SUM(amount) AS total FROM sales WHERE customer_id IS NOT NULL GROUP BY customer_id) SELECT ROUND(AVG(total), 2) FROM spend", [[149.17]]],
    ["WITH spend AS (SELECT customer_id, SUM(amount) AS total FROM sales WHERE customer_id IS NOT NULL GROUP BY customer_id), named AS (SELECT c.country, s.total FROM spend s JOIN customers c ON c.customer_id = s.customer_id) SELECT country, SUM(total) FROM named GROUP BY country ORDER BY 2 DESC", [["USA", 390], ["UK", 370], ["Japan", 135]]],
    ["WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 5) SELECT SUM(x) FROM n", [[15]]],
  ],
};

// ---------- Window functions ----------
const winLines = [
  { code: "SELECT city, sale_id, amount,", why: "Every row stays: unlike GROUP BY, window functions don't squash rows." },
  { code: "       RANK() OVER (", why: "RANK() numbers the rows. OVER (…) says which rows to look at." },
  { code: "         PARTITION BY city", why: "Rank separately inside each city, like a mini GROUP BY that keeps the rows." },
  { code: "         ORDER BY amount DESC", why: "Biggest amount gets rank 1." },
  { code: "       ) AS rank_in_city", why: "Name the new column." },
  { code: "FROM sales", why: "The month of sales." },
  { code: "WHERE amount IS NOT NULL;", why: "Leave out the sale with no amount." },
];
export const windows: SqlTopic = {
  lines: winLines,
  start: q(winLines),
  hint: "Remove PARTITION BY city to rank across all cities at once.",
  challenge: { text: "show only each city's biggest sale. (Answer: London #5 $160, New York #1 $120, Tokyo #11 $95.)", solution: "SELECT city, sale_id, amount FROM (SELECT city, sale_id, amount, ROW_NUMBER() OVER (PARTITION BY city ORDER BY amount DESC) AS rn FROM sales WHERE amount IS NOT NULL) WHERE rn = 1 ORDER BY city;", rows: [["London", 5, 160], ["New York", 1, 120], ["Tokyo", 11, 95]] },
  patterns: [
    { name: "Running total", why: "SUM() OVER (ORDER BY …) adds up as it goes. London's month, day by day.", query: "SELECT sale_date, amount,\n       SUM(amount) OVER (ORDER BY sale_date, sale_id) AS running_total\nFROM sales\nWHERE city = 'London';" },
    { name: "Top 1 per group", why: "ROW_NUMBER per city, then keep number 1. A very common interview question.", query: "SELECT city, sale_id, amount\nFROM (\n  SELECT city, sale_id, amount,\n         ROW_NUMBER() OVER (PARTITION BY city ORDER BY amount DESC) AS rn\n  FROM sales WHERE amount IS NOT NULL\n)\nWHERE rn = 1;" },
    { name: "Compare with previous", why: "LAG looks at the row before. Here: New York's previous sale.", query: "SELECT sale_id, sale_date, amount,\n       LAG(amount) OVER (ORDER BY sale_date, sale_id) AS previous,\n       amount - LAG(amount) OVER (ORDER BY sale_date, sale_id) AS change\nFROM sales\nWHERE city = 'New York';" },
    { name: "Compare with average", why: "AVG() OVER (PARTITION BY …) puts each city's average on every row.", query: "SELECT city, sale_id, amount,\n       AVG(amount) OVER (PARTITION BY city) AS city_avg,\n       amount - AVG(amount) OVER (PARTITION BY city) AS vs_avg\nFROM sales\nWHERE city = 'Tokyo';" },
  ],
  facts: [
    ["SELECT city, sale_id, RANK() OVER (PARTITION BY city ORDER BY amount DESC) FROM sales WHERE amount IS NOT NULL AND city = 'Tokyo'", [["Tokyo", 11, 1], ["Tokyo", 3, 2], ["Tokyo", 6, 3]]],
    ["SELECT sale_date, SUM(amount) OVER (ORDER BY sale_date, sale_id) FROM sales WHERE city = 'London'", [["2026-11-02", 80], ["2026-11-10", 240], ["2026-11-17", 290], ["2026-11-24", 290], ["2026-11-30", 420]]],
    ["SELECT sale_id, LAG(amount) OVER (ORDER BY sale_date, sale_id) FROM sales WHERE city = 'New York'", [[1, null], [4, 120], [7, 90], [9, 70]]],
    ["SELECT sale_id, amount - AVG(amount) OVER (PARTITION BY city) FROM sales WHERE city = 'Tokyo'", [[3, -5], [6, -25], [11, 30]]],
    ["SELECT amount, RANK() OVER (ORDER BY amount DESC), DENSE_RANK() OVER (ORDER BY amount DESC), ROW_NUMBER() OVER (ORDER BY amount DESC) FROM (SELECT 100 AS amount UNION ALL SELECT 90 UNION ALL SELECT 90 UNION ALL SELECT 80)", [[100, 1, 1, 1], [90, 2, 2, 2], [90, 2, 2, 3], [80, 4, 3, 4]]],
  ],
};

// ---------- Creating tables ----------
const createLines = [
  { code: "CREATE TABLE products (", why: "Make a new, empty table called products." },
  { code: "  product_id INTEGER PRIMARY KEY,", why: "A whole-number key that must be unique on every row." },
  { code: "  name       TEXT NOT NULL,", why: "Text that can't be left empty." },
  { code: "  price      REAL CHECK (price > 0)", why: "A decimal number; CHECK rejects zero or negative prices." },
  { code: ");", why: "The table is defined." },
  { code: "INSERT INTO products (product_id, name, price)", why: "Add rows, naming the columns we fill…" },
  { code: "VALUES (1, 'Coffee', 4.5), (2, 'Tea', 3.0);", why: "…with one bracket of values per row." },
  { code: "UPDATE products SET price = 5.0 WHERE name = 'Coffee';", why: "Change existing rows. Always with a WHERE, or every row changes!" },
  { code: "SELECT * FROM products;", why: "Look at the result." },
];
export const creating: SqlTopic = {
  lines: createLines,
  start: q(createLines),
  hint: "Try inserting a product with price 0, or with no name: the database will refuse it.",
  challenge: { text: "add a third product, Cocoa at 4.0, then show all products. (You should see 3 rows.)", solution: "CREATE TABLE products (product_id INTEGER PRIMARY KEY, name TEXT NOT NULL, price REAL CHECK (price > 0)); INSERT INTO products VALUES (1, 'Coffee', 4.5), (2, 'Tea', 3.0); UPDATE products SET price = 5.0 WHERE name = 'Coffee'; INSERT INTO products VALUES (3, 'Cocoa', 4.0); SELECT * FROM products;", rows: [[1, "Coffee", 5], [2, "Tea", 3], [3, "Cocoa", 4]] },
  patterns: [
    { name: "Delete rows", why: "DELETE removes rows. Like UPDATE, it needs a WHERE.", query: "CREATE TABLE t AS SELECT * FROM sales;\nDELETE FROM t WHERE amount IS NULL;\nSELECT COUNT(*) AS rows_left FROM t;" },
    { name: "Table from a query", why: "CREATE TABLE … AS SELECT saves a query's result as a new table.", query: "CREATE TABLE city_totals AS\n  SELECT city, SUM(amount) AS total FROM sales GROUP BY city;\nSELECT * FROM city_totals ORDER BY total DESC;" },
    { name: "Rules protect data", why: "A NOT NULL column refuses an empty value. Run it: the database says no.", query: "CREATE TABLE people (id INTEGER PRIMARY KEY, name TEXT NOT NULL);\nINSERT INTO people (id, name) VALUES (1, NULL);" },
    { name: "A foreign key", why: "REFERENCES links a column to another table's key.", query: "PRAGMA foreign_keys = ON;\nCREATE TABLE visits (\n  visit_id INTEGER PRIMARY KEY,\n  customer_id INTEGER REFERENCES customers(customer_id)\n);\nINSERT INTO visits VALUES (1, 101);\nSELECT v.visit_id, c.name FROM visits v JOIN customers c USING (customer_id);" },
  ],
  facts: [
    ["CREATE TABLE t AS SELECT * FROM sales; DELETE FROM t WHERE amount IS NULL; SELECT COUNT(*) FROM t", [[11]]],
    ["CREATE TABLE city_totals AS SELECT city, SUM(amount) AS total FROM sales GROUP BY city; SELECT * FROM city_totals ORDER BY total DESC", [["London", 420], ["New York", 390], ["Tokyo", 195]]],
  ],
};

// ---------- Indexes & speed ----------
/** 100,000 made-up app events, generated inside the database. */
export const EVENTS_SETUP = `CREATE TABLE events (event_id INTEGER PRIMARY KEY, user_id INTEGER, city TEXT, amount INTEGER);
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 100000)
INSERT INTO events SELECT i, i % 5000, CASE i % 3 WHEN 0 THEN 'London' WHEN 1 THEN 'New York' ELSE 'Tokyo' END, (i * 37) % 200 FROM n;`;
const idxLines = [
  { code: "EXPLAIN QUERY PLAN", why: "Don't run the query: show how the database plans to run it." },
  { code: "SELECT * FROM events", why: "100,000 events…" },
  { code: "WHERE user_id = 42;", why: "…but we only want one user's. Without an index, the plan says SCAN: read every row." },
];
export const indexes: SqlTopic = {
  lines: idxLines,
  start: q(idxLines),
  hint: "Add CREATE INDEX idx_user ON events(user_id); as the first line and run again: the plan changes to SEARCH … USING INDEX.",
  challenge: { text: "create an index on user_id, then check the plan. It should say SEARCH events USING INDEX.", solution: "CREATE INDEX idx_user ON events(user_id); EXPLAIN QUERY PLAN SELECT * FROM events WHERE user_id = 42;", rows: [[3, 0, 61, "SEARCH events USING INDEX idx_user (user_id=?)"]] },
  patterns: [
    { name: "By primary key", why: "The primary key already has an index: SEARCH, not SCAN.", query: "EXPLAIN QUERY PLAN\nSELECT * FROM events WHERE event_id = 42;" },
    { name: "Index used", why: "With an index on user_id, the database jumps straight to the matching rows.", query: "CREATE INDEX idx_user ON events(user_id);\nEXPLAIN QUERY PLAN\nSELECT * FROM events WHERE user_id = 42;" },
    { name: "Index ignored", why: "Wrapping the column in a calculation stops the index being used.", query: "CREATE INDEX idx_user ON events(user_id);\nEXPLAIN QUERY PLAN\nSELECT * FROM events WHERE user_id + 0 = 42;" },
    { name: "The answer", why: "The query itself: 20 events for user 42.", query: "SELECT COUNT(*) AS events, SUM(amount) AS total\nFROM events WHERE user_id = 42;" },
  ],
  facts: [
    ["EXPLAIN QUERY PLAN SELECT * FROM events WHERE user_id = 42", [[2, 0, 216, "SCAN events"]]],
    ["SELECT COUNT(*) FROM events WHERE user_id = 42", [[20]]],
  ],
};

export const SQL2: Record<string, SqlTopic> = { nulls, caseWhen, dates, subqueries, ctes, windows, creating, indexes };
