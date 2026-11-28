import { describe, expect, it } from "vitest";
import { pivot } from "../../src/lib/pivot";
import { orders } from "../../src/data/datasets";

describe("pivot (numbers quoted in the Pivot tables lesson)", () => {
  it("sum by city", () => {
    const p = pivot(orders, "city", null, "Sum");
    expect(p.rowKeys.map((r) => [r, p.rowTotal(r)])).toEqual([["London", 290], ["New York", 280], ["Tokyo", 100]]);
    expect(p.grand).toBe(670);
  });
  it("city × product", () => {
    const p = pivot(orders, "city", "product", "Sum");
    expect(p.cell("London", "Coffee")).toBe(210);
    expect(p.cell("New York", "Tea")).toBe(90);
    expect(p.colTotal("Coffee")).toBe(460);
    expect(p.colTotal("Tea")).toBe(210);
  });
  it("count and average", () => {
    expect(pivot(orders, "product", null, "Count").rowTotal("Coffee")).toBe(5);
    expect(pivot(orders, "product", null, "Average").rowTotal("Coffee")).toBe(92);
    expect(pivot(orders, "city", null, "Average").grand).toBe(83.8);
  });
});
