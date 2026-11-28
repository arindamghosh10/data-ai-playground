/**
 * Re-runs every pandas/NumPy example with the same pandas/NumPy versions Pyodide uses (.venv-py) and
 * checks the outputs shown in the lessons still match. If this fails after an intentional change,
 * run `npm run gen:outputs` and review the diff.
 */
import { describe, expect, it } from "vitest";
import { PD } from "../../src/data/pandas";
import { hasNativePython, runNative } from "../../scripts/native-python.mts";

describe("pandas test environment", () => {
  it("exists (run `npm run setup:py` once)", () => expect(hasNativePython()).toBe(true));
});

describe.skipIf(!hasNativePython()).each(Object.entries(PD))("pandas topic %s", (_, t) => {
  it("main example output matches the lesson", () => expect(runNative(t.main.code)).toBe(t.main.output));
  it("has one explanation per line", () => expect(t.whys).toHaveLength(t.main.code.split("\n").length));
  it.each(t.patterns.map((p) => [p.name, p.s.code, p.s.output]))("pattern %s", (_, code, output) => expect(runNative(code)).toBe(output));
  it("challenge answer", () => expect(runNative(t.challenge.solution)).toBe(t.challenge.output));
  it.each(t.claims)("claim: %s", (code, want) => expect(runNative(code)).toBe(want));
});

describe.skipIf(!hasNativePython())("orders-table claims", () => {
  it("coffee under $100 is orders 3, 7, 8", () => expect(runNative('import pandas as pd\ndf = pd.read_csv("/data/orders.csv")\nprint(df[(df["product"] == "Coffee") & (df["amount"] < 100)]["order_id"].tolist())')).toBe("[3, 7, 8]"));
  it("melt with store/jan/feb/mar", () => expect(runNative('import pandas as pd\ndf = pd.DataFrame({"store": ["A"], "jan": [1], "feb": [2], "mar": [3]})\nprint(len(df.melt(id_vars="store", var_name="month", value_name="sales")))')).toBe("3"));
});

describe.skipIf(!hasNativePython())("numbers quoted in the pandas lessons", () => {
  const q = (code: string) => runNative(`import pandas as pd\nsales = pd.read_csv("/data/sales.csv")\ncustomers = pd.read_csv("/data/customers.csv")\n${code}`);
  it.each([
    ['print(len(sales.merge(customers, on="customer_id", how="inner")))', "10"],
    ['print(sales["amount"].count(), len(sales))', "11 12"],
    ['print(round(sales.loc[sales["product"] == "Coffee", "amount"].mean(), 1))', "99.4"],
    ['print(pd.crosstab(sales["city"], sales["product"]).values.sum())', "12"],
    ['m = sales.merge(customers, on="customer_id")\nprint(m.groupby("country")["amount"].sum().idxmax())', "USA"],
    ['print(sales.groupby("city").size()["London"], sales.groupby("city")["amount"].count()["London"])', "5 4"],
    ['print(sales.groupby("city")["amount"].mean().idxmax(), sales.groupby("city")["amount"].mean().max())', "London 105.0"],
    ['print(sales.groupby("city")["amount"].sum()["London"])', "420.0"],
    ['print(len(sales) - len(sales.dropna()))', "3"],
    ['import numpy as np\nprint(np.nan == np.nan)', "False"],
    ['print(sales.pivot_table(index="city", columns="product", values="amount").loc["London", "Coffee"].round(1))', "113.3"],
    ['try:\n    sales.pivot(index="city", columns="product", values="amount")\nexcept ValueError as e:\n    print("ValueError")', "ValueError"],
    ['s = sales.copy()\ns["sale_date"] = pd.to_datetime(s["sale_date"])\nprint(s.set_index("sale_date")["amount"].resample("W").sum().index[0].date())', "2026-11-08"],
    ['print(sales.loc[sales["city"] == "London", "product"].value_counts()["Coffee"])', "3"],
  ])("%s", (code, want) => expect(q(code)).toBe(want));
});
