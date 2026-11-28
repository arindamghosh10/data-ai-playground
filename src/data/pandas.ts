/**
 * Examples for the pandas & NumPy track. Outputs are not typed by hand: `npm run gen:outputs`
 * runs every example with the same pandas/NumPy versions Pyodide uses and saves the results in
 * pandas-outputs.json; tests/unit/pandas-facts.test.ts re-runs them and fails if anything changed.
 */
import OUT from "./pandas-outputs.json";
import type { Snippet } from "./python";

export interface PdPattern { name: string; why: string; s: Snippet }
export interface PdTopic { main: Snippet; whys: string[]; patterns: PdPattern[]; challenge: { text: string; solution: string; output: string }; claims: [string, string][] }

const out = OUT as Record<string, string>;
function topic(id: string, t: { main: string; whys: string[]; patterns: { name: string; why: string; code: string }[]; challenge: { text: string; solution: string }; claims?: [string, string][] }): PdTopic {
  return {
    main: { code: t.main, output: out[`${id}.main`] ?? "" },
    whys: t.whys,
    patterns: t.patterns.map((p, i) => ({ name: p.name, why: p.why, s: { code: p.code, output: out[`${id}.p${i}`] ?? "" } })),
    challenge: { ...t.challenge, output: out[`${id}.challenge`] ?? "" },
    claims: t.claims ?? [],
  };
}

export const SOURCES = {
  numpy: {
    main: 'import numpy as np\n\ncups = np.array([42, 38, 51, 45, 40, 70, 64])\nprint(cups * 2)\nprint(cups.mean(), np.median(cups))\nprint(cups[cups > 50])\nprint(cups.shape, cups.dtype)',
    whys: [
      "Import NumPy. np is the nickname everyone uses.",
      "",
      "np.array turns a list into an array: a block of numbers of one type, stored efficiently.",
      "Math applies to every value at once. No loop needed.",
      "Statistics are built in: mean and median of the week.",
      "A filter: keep only the values over 50.",
      "shape is the size (7 values); dtype is the type of every value.",
    ],
    patterns: [
      { name: "Math between arrays", why: "Arrays of the same size combine value by value.", code: "import numpy as np\ncups = np.array([42, 38, 51])\nprice = np.array([3.5, 3.5, 4.0])\nprint(cups * price)\nprint((cups * price).sum())" },
      { name: "2D: weeks × days", why: "A table of numbers. axis=1 works across each row, axis=0 down each column.", code: "import numpy as np\nweeks = np.array([[42, 38, 51, 45, 40, 70, 64],\n                  [48, 50, 49, 52, 51, 50, 50]])\nprint(weeks.shape)\nprint(weeks.sum(axis=1))\nprint(weeks.max(axis=0))" },
      { name: "where", why: "np.where picks one value or another for every element.", code: 'import numpy as np\ncups = np.array([42, 38, 51, 45, 40, 70, 64])\nprint(np.where(cups >= 50, "busy", "quiet"))' },
      { name: "Random, repeatable", why: "A seeded generator gives the same \"random\" numbers every run.", code: "import numpy as np\nrng = np.random.default_rng(42)\nprint(rng.integers(1, 7, size=5))" },
    ],
    challenge: { text: "print the standard deviation of cups, rounded to 1 decimal place. Hint: cups.std().", solution: "import numpy as np\ncups = np.array([42, 38, 51, 45, 40, 70, 64])\nprint(round(cups.std(), 1))" },
    claims: [
      ["print([1, 2] * 2)", "[1, 2, 1, 2]"],
      ["import numpy as np\nprint(np.array([1, 2]) * 2)", "[2 4]"],
      ["import numpy as np\nprint(np.array([1, 2.5]).dtype)", "float64"],
    ] as [string, string][],
  },
  dataframes: {
    main: 'import pandas as pd\n\ndf = pd.read_csv("/data/orders.csv")\nprint(df.head(3))\nprint(df.shape)\nprint(df.dtypes)\nprint(df["amount"].sum())',
    whys: [
      "Import pandas. pd is the standard nickname.",
      "",
      "read_csv loads a CSV file into a DataFrame: a table with named columns.",
      "head(3) shows the first 3 rows. The numbers on the left are the index (row labels).",
      "shape is (rows, columns).",
      "dtypes shows each column's type. pandas worked out the numbers for you.",
      "A column is a Series; sum() adds it up.",
    ],
    patterns: [
      { name: "From a dictionary", why: "Build a small DataFrame by hand: one list per column.", code: 'import pandas as pd\ndf = pd.DataFrame({"city": ["London", "Tokyo"], "cups": [42, 50]})\nprint(df)' },
      { name: "Summary statistics", why: "describe() gives count, mean, spread and percentiles for number columns.", code: 'import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(df["amount"].describe())' },
      { name: "New column", why: "Calculate a column from others; it's added to every row.", code: 'import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\ndf["tip"] = df["amount"] * 0.1\nprint(df[["amount", "tip"]].head(3))' },
      { name: "Count values", why: "value_counts() counts each distinct value in a column.", code: 'import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(df["city"].value_counts())' },
    ],
    challenge: { text: "print the average order amount. Hint: .mean() on the amount column.", solution: 'import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(df["amount"].mean())' },
    claims: [
      ['import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(len(df), len(df.columns))', "8 4"],
      ['import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(type(df["amount"]).__name__)', "Series"],
    ] as [string, string][],
  },
  selecting: {
    main: 'import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\n\nprint(df[["city", "amount"]].head(3))\nbig = df[df["amount"] > 100]\nprint(big)\nprint(df.loc[df["city"] == "London", "amount"].tolist())',
    whys: [
      "Import pandas.",
      "Load Maya's 8 orders.",
      "",
      "Double brackets with a list of names pick those columns.",
      "A condition in brackets keeps only the rows where it's True.",
      "Print the big orders: 2 rows. Their index labels (0 and 4) are kept.",
      ".loc[rows, column]: London's rows, amount column only, as a plain list.",
    ],
    patterns: [
      { name: "AND / OR", why: "Combine conditions with & (and) and | (or). Each condition needs brackets.", code: 'import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(df[(df["product"] == "Coffee") & (df["amount"] < 100)])' },
      { name: "isin", why: "Keep rows whose value is in a list, like SQL's IN.", code: 'import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(df[df["city"].isin(["Tokyo", "London"])]["order_id"].tolist())' },
      { name: "Sort and top N", why: "sort_values then head: the 3 biggest orders.", code: 'import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(df.sort_values("amount", ascending=False).head(3))' },
      { name: "By position (iloc)", why: "iloc selects by position: first 2 rows, first 2 columns.", code: 'import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(df.iloc[:2, :2])' },
    ],
    challenge: { text: "print the order_ids of New York's coffee orders as a list.", solution: 'import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(df[(df["city"] == "New York") & (df["product"] == "Coffee")]["order_id"].tolist())' },
    claims: [
      ['import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(len(df[df["amount"] > 100]))', "2"],
    ] as [string, string][],
  },
  cleaning: {
    main: 'import pandas as pd\ndf = pd.read_csv("/data/messy_orders.csv")\n\ndf["city"] = df["city"].str.strip().str.title()\ndf["product"] = df["product"].str.title()\ndf["amount"] = df["amount"].str.replace("[$,]", "", regex=True).astype(float)\ndf = df.drop_duplicates()\nprint(df)',
    whys: [
      "Import pandas.",
      "Load a messy export: odd spaces, mixed capitals, dollar signs, a duplicate row, gaps.",
      "",
      ".str applies text methods to the whole column: remove spaces, then Title Case.",
      "Make product names consistent: coffee → Coffee.",
      "Remove $ and , from the amounts, then turn the text into numbers.",
      "Drop the exact duplicate row (order 3 appeared twice).",
      "Look at the result. Something is still odd: check order 5.",
    ],
    patterns: [
      { name: "Check for duplicates", why: "Count duplicate rows before removing them, so you can report it.", code: 'import pandas as pd\ndf = pd.read_csv("/data/messy_orders.csv")\nprint(df.duplicated().sum())\nprint(len(df), len(df.drop_duplicates()))' },
      { name: "Fix dates", why: "errors=\"coerce\" turns values that aren't dates into NaT (missing) instead of crashing.", code: 'import pandas as pd\ndf = pd.read_csv("/data/messy_orders.csv")\ndates = pd.to_datetime(df["order_date"], errors="coerce")\nprint(dates.isna().sum())\nprint(df.loc[dates.isna(), "order_date"].tolist())' },
      { name: "Spot outliers", why: "Sorting or describe() shows values that don't fit. $1,160 for one coffee is almost certainly a typo for $160.", code: 'import pandas as pd\ndf = pd.read_csv("/data/messy_orders.csv")\namount = df["amount"].str.replace("[$,]", "", regex=True).astype(float)\nprint(amount.sort_values(ascending=False).head(3).tolist())' },
      { name: "Map messy labels", why: "Replace known variations with one standard value.", code: 'import pandas as pd\ncities = pd.Series(["NYC", "New York", "new york", "London"])\nclean = cities.str.title().replace({"Nyc": "New York"})\nprint(clean.value_counts())' },
    ],
    challenge: { text: "after cleaning, how many rows are left? Print len(df).", solution: 'import pandas as pd\ndf = pd.read_csv("/data/messy_orders.csv")\ndf["city"] = df["city"].str.strip().str.title()\ndf["product"] = df["product"].str.title()\ndf["amount"] = df["amount"].str.replace("[$,]", "", regex=True).astype(float)\ndf = df.drop_duplicates()\nprint(len(df))' },
    claims: [
      ['import pandas as pd\nprint(" new york ".strip().title())', "New York"],
    ] as [string, string][],
  },
  missing: {
    main: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\n\nprint(sales.isna().sum())\nprint(round(sales["amount"].mean(), 2))\nprint(round(sales["amount"].fillna(0).mean(), 2))',
    whys: [
      "Import pandas.",
      "Load the month of sales. Empty cells become NaN, pandas' marker for missing.",
      "",
      "isna() marks missing cells; sum() counts them per column.",
      "mean() skips missing values: it divides by the 11 known amounts.",
      "Filling the gap with 0 first gives a different average: decide what missing means.",
    ],
    patterns: [
      { name: "Show the rows", why: "Look at the rows with gaps before deciding what to do.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(sales[sales["amount"].isna()])' },
      { name: "Drop rows", why: "dropna(subset=…) removes rows missing a value you need.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(len(sales), len(sales.dropna(subset=["amount"])))' },
      { name: "Fill with the median", why: "A common, simple choice for numbers: fill gaps with a typical value.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nmedian = sales["amount"].median()\nprint(median)\nprint(sales["amount"].fillna(median).tolist())' },
      { name: "Why ids turn into decimals", why: "A NaN in a whole-number column makes it float. The Int64 type keeps whole numbers with gaps.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(sales["customer_id"].head(3).tolist())\nprint(sales["customer_id"].astype("Int64").head(3).tolist())' },
    ],
    challenge: { text: "print how many sales have no customer.", solution: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(sales["customer_id"].isna().sum())' },
  },
  groupby: {
    main: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\n\nby_city = sales.groupby("city")["amount"].sum()\nprint(by_city)\nprint(sales.groupby("city")["amount"].agg(["count", "sum", "mean"]).round(1))',
    whys: [
      "Import pandas.",
      "Load the month of sales.",
      "",
      "Group the rows by city, take the amount column, add up each group. Exactly SQL's GROUP BY.",
      "One total per city. The cities became the index.",
      "agg() computes several summaries at once. count skips the missing amount.",
    ],
    patterns: [
      { name: "Two columns", why: "Group by city and product; reset_index turns the result back into a normal table.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(sales.groupby(["city", "product"])["amount"].sum().reset_index())' },
      { name: "Sort the groups", why: "Results are Series or DataFrames, so sort and head work as usual.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(sales.groupby("city")["amount"].sum().sort_values(ascending=False).head(2))' },
      { name: "size vs count", why: "size counts rows; count counts non-missing values.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(sales.groupby("city").size().tolist())\nprint(sales.groupby("city")["amount"].count().tolist())' },
      { name: "Share of group (transform)", why: "transform returns one value per original row, like a window function.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nsales["city_total"] = sales.groupby("city")["amount"].transform("sum")\nsales["share"] = (sales["amount"] / sales["city_total"]).round(2)\nprint(sales.loc[sales["city"] == "Tokyo", ["sale_id", "amount", "share"]])' },
    ],
    challenge: { text: "print the average sale amount for each product, rounded to 1 decimal place.", solution: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(sales.groupby("product")["amount"].mean().round(1))' },
  },
  merging: {
    main: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\ncustomers = pd.read_csv("/data/customers.csv")\n\nmerged = sales.merge(customers[["customer_id", "name", "country"]], on="customer_id", how="left")\nprint(merged[["sale_id", "amount", "name", "country"]].head(4))\nprint(merged.groupby("country")["amount"].sum())',
    whys: [
      "Import pandas.",
      "Load the sales…",
      "…and the customers.",
      "",
      "merge is pandas' JOIN: match rows on customer_id. how=\"left\" keeps every sale.",
      "Sale 3 had no customer, so its name and country are NaN (missing).",
      "Now we can total by country, which only the customers table knew.",
    ],
    patterns: [
      { name: "inner vs left", why: "inner keeps only sales with a matching customer.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\ncustomers = pd.read_csv("/data/customers.csv")\nprint(len(sales.merge(customers, on="customer_id", how="inner")))\nprint(len(sales.merge(customers, on="customer_id", how="left")))' },
      { name: "Who never bought", why: "indicator=True labels where each row came from; left_only means no match.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\ncustomers = pd.read_csv("/data/customers.csv")\nm = customers.merge(sales[["customer_id"]].drop_duplicates(), on="customer_id", how="left", indicator=True)\nprint(m.loc[m["_merge"] == "left_only", "name"].tolist())' },
      { name: "Stack tables (concat)", why: "concat puts tables with the same columns on top of each other.", code: 'import pandas as pd\nnov = pd.DataFrame({"month": ["Nov"], "revenue": [1005]})\ndec = pd.DataFrame({"month": ["Dec"], "revenue": [1200]})\nprint(pd.concat([nov, dec], ignore_index=True))' },
      { name: "Check the join", why: "validate= stops the merge if keys aren't as unique as you expect, preventing duplicated rows.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\ncustomers = pd.read_csv("/data/customers.csv")\nm = sales.merge(customers, on="customer_id", how="left", validate="many_to_one")\nprint(len(m) == len(sales))' },
    ],
    challenge: { text: "print how many sales were made by customers from the USA.", solution: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\ncustomers = pd.read_csv("/data/customers.csv")\nm = sales.merge(customers, on="customer_id", how="left")\nprint((m["country"] == "USA").sum())' },
  },
  reshaping: {
    main: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\n\nwide = sales.pivot_table(index="city", columns="product", values="amount", aggfunc="sum")\nprint(wide)\nlong = wide.reset_index().melt(id_vars="city", value_name="amount")\nprint(long)',
    whys: [
      "Import pandas.",
      "Load the month of sales.",
      "",
      "pivot_table: cities down the side, products across the top, sum of amount in each cell.",
      "A wide table: easy for people to read.",
      "melt goes back: one row per city and product. A long table: easy for code to process.",
      "Six rows: 3 cities × 2 products.",
    ],
    patterns: [
      { name: "Totals and zeros", why: "margins=True adds totals; fill_value=0 replaces empty cells.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(sales.pivot_table(index="city", columns="product", values="amount", aggfunc="sum", fill_value=0, margins=True))' },
      { name: "Count table (crosstab)", why: "crosstab counts how many rows fall in each combination.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(pd.crosstab(sales["city"], sales["product"]))' },
      { name: "unstack", why: "unstack moves an index level into columns: a groupby result becomes a wide table.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(sales.groupby(["city", "product"])["amount"].mean().round(1).unstack())' },
    ],
    challenge: { text: "use pd.crosstab to count sales per city and product, and print the count for London coffee. Hint: .loc[\"London\", \"Coffee\"].", solution: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\nprint(pd.crosstab(sales["city"], sales["product"]).loc["London", "Coffee"])' },
  },
  dates: {
    main: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv", parse_dates=["sale_date"])\n\nprint(sales["sale_date"].dtype)\nprint(sales["sale_date"].dt.day_name().value_counts())\nweekly = sales.set_index("sale_date")["amount"].resample("W").sum()\nprint(weekly)',
    whys: [
      "Import pandas.",
      "parse_dates turns the date column into real dates while loading.",
      "",
      "datetime64: a real date type, not text.",
      ".dt gives date tools for the whole column: here, the weekday name.",
      "resample(\"W\") groups by week. Weeks end on Sunday, and each is labeled with that Sunday.",
      "Weekly revenue: a time series, ready to chart.",
    ],
    patterns: [
      { name: "Date parts", why: "Pull out month, day or weekday for grouping.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv", parse_dates=["sale_date"])\nprint(sales["sale_date"].dt.month.unique().tolist())\nprint(sales["sale_date"].dt.day.head(3).tolist())' },
      { name: "A date range", why: "Real dates compare correctly with date strings.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv", parse_dates=["sale_date"])\nmid = sales[(sales["sale_date"] >= "2026-11-09") & (sales["sale_date"] <= "2026-11-17")]\nprint(mid["sale_id"].tolist())' },
      { name: "Days between", why: "Subtracting dates gives a duration; .dt.days turns it into a number.", code: 'import pandas as pd\ncustomers = pd.read_csv("/data/customers.csv", parse_dates=["signup_date"])\ndays = (pd.Timestamp("2026-11-30") - customers["signup_date"]).dt.days\nprint(days.tolist())' },
      { name: "Rolling average", why: "rolling(3).mean() smooths a series: each value is the average of the last 3.", code: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv", parse_dates=["sale_date"])\ndaily = sales.groupby("sale_date")["amount"].sum()\nprint(daily.rolling(3).mean().round(1).tolist())' },
    ],
    challenge: { text: "print the total amount sold on Mondays.", solution: 'import pandas as pd\nsales = pd.read_csv("/data/sales.csv", parse_dates=["sale_date"])\nprint(sales.loc[sales["sale_date"].dt.day_name() == "Monday", "amount"].sum())' },
  },
};

export const PD = Object.fromEntries(Object.entries(SOURCES).map(([id, t]) => [id, topic(id, t)])) as Record<keyof typeof SOURCES, PdTopic>;
