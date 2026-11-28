/** Every number quoted in the Spreadsheets lessons, recomputed with the lesson's own engines. */
import { describe, expect, it } from "vitest";
import { display, evaluate } from "../../src/lib/sheet";
import { shopGrid } from "../../src/data/sheets";
import { pivot } from "../../src/lib/pivot";
import { orders } from "../../src/data/datasets";
import { SCENARIOS, niceScale } from "../../src/components/islands/ChartPicker";

const g = shopGrid(true);
const ev = (f: string) => display(evaluate(f, g));

describe("Formulas lesson table", () => {
  it.each([
    ["=SUM(D2:D9)", "670"],
    ["=AVERAGE(D2:D9)", "83.75"],
    ['=COUNTIF(B2:B9,"London")', "3"],
    ['=COUNTIF(D2:D9,">100")', "2"],
    ['=SUMIF(C2:C9,"Coffee",D2:D9)', "460"],
    ['=IF(D2>100,"big","small")', "big"],
    ["=ROUND(AVERAGE(D2:D9),0)", "84"],
    ['=SUMIF(B2:B9,"London",D2:D9)', "290"],
    ['=COUNTIF(C2:C9,"Tea")', "3"],
    ["=COUNT(C2:C9)", "0"],
  ])("%s → %s", (f, want) => expect(ev(f)).toBe(want));
  it("London coffee (SUMIFS answer) is 210", () => expect(pivot(orders, "city", "product", "Sum").cell("London", "Coffee")).toBe(210));
});

describe("Sorting & filtering lesson", () => {
  it("biggest first is #5", () => expect([...orders].sort((a, b) => b.amount - a.amount)[0].order_id).toBe(5));
  it("London: 3 rows; >= 100: #1, #5; Tea and >= 80: #2, #4", () => {
    expect(orders.filter((o) => o.city === "London")).toHaveLength(3);
    expect(orders.filter((o) => o.amount >= 100).map((o) => o.order_id)).toEqual([1, 5]);
    expect(orders.filter((o) => o.product === "Tea" && o.amount >= 80).map((o) => o.order_id)).toEqual([2, 4]);
  });
});

describe("Lookups lesson", () => {
  it.each([
    ["=XLOOKUP(B3,F2:F5,G2:G5)", "UK"],
    ["=VLOOKUP(B3,F2:G5,2,FALSE)", "UK"],
    ["=XLOOKUP(B4,F2:F5,G2:G5)", "Japan"],
    ['=XLOOKUP("Tokyo",F2:F5,G2:G5)', "Japan"],
    ['=XLOOKUP("Rome",F2:F5,G2:G5,"not found")', "not found"],
    ['=XLOOKUP("Rome",F2:F5,G2:G5)', "#N/A"],
  ])("%s → %s", (f, want) => expect(ev(f)).toBe(want));
});

describe("Pivot and chart lessons", () => {
  it("pattern table answers", () => {
    expect(pivot(orders, "city", null, "Sum").rowTotal("London")).toBe(290);
    const c = pivot(orders, "product", null, "Count");
    expect([c.rowTotal("Coffee"), c.rowTotal("Tea")]).toEqual([5, 3]);
    const a = pivot(orders, "product", null, "Average");
    expect([a.rowTotal("Coffee"), a.rowTotal("Tea")]).toEqual([92, 70]);
    expect(pivot(orders, "city", "product", "Sum").cell("New York", "Tea")).toBe(90);
  });
  it("chart data matches the lesson", () => {
    expect(SCENARIOS.find((s) => s.id === "compare")!.data).toEqual([{ label: "London", value: 290 }, { label: "New York", value: 280 }, { label: "Tokyo", value: 100 }]);
    expect(SCENARIOS.find((s) => s.id === "share")!.data.map((d) => d.value)).toEqual([460, 210]);
  });
});

describe("chart axis steps are round numbers", () => {
  it.each([
    [0, 290, 300, 50],
    [0, 70, 80, 20],
    [270, 290, 290, 5],
    [0, 460, 500, 100],
  ])("niceScale(%i, %i) → top %i, step %i", (min, v, top, step) => expect(niceScale(min, v)).toEqual({ max: top, step }));
});
