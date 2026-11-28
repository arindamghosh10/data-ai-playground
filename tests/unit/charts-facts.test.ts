/**
 * Re-runs every Charts-track example with the same matplotlib/seaborn/Plotly versions as the site uses
 * and checks the printed output and the number of charts still match what the lessons show.
 * Also checks the numbers behind the interactive chart widgets.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CH } from "../../src/data/charts";
import { hasNativePython, runNativeCharts } from "../../scripts/native-python.mts";
import { dashboard, revenueByCity, revenueByWeek, WEEKS, weekEnding } from "../../src/lib/chartdata";
import { honestNumbers, honestSteps } from "../../src/data/animations/charts";

const root = join(import.meta.dirname, "..", "..");
const all = Object.entries(CH).flatMap(([id, t]) => [
  ...(t.main ? [[`${id} main`, t.main] as const] : []),
  ...t.patterns.map((p) => [`${id}: ${p.name}`, p.s] as const),
]);

describe.skipIf(!hasNativePython())("chart examples", () => {
  it.each(all)("%s: output and chart count match", (_, s) => {
    const r = runNativeCharts(s.code);
    expect(r.text).toBe(s.output);
    expect(r.images.length).toBe(s.images.length);
  });
  it.each(Object.entries(CH).filter(([, t]) => t.challenge))("%s challenge", (_, t) => {
    expect(runNativeCharts(t.challenge!.solution).text).toBe(t.challenge!.output);
  });
});

describe("chart images exist and are real PNGs", () => {
  it.each(all.flatMap(([n, s]) => s.images.map((img) => [n, img])))("%s → %s", (_, img) => {
    const file = join(root, "public", img);
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file).subarray(1, 4).toString()).toBe("PNG");
  });
});

describe("numbers behind the chart widgets", () => {
  it("revenue by city", () => expect(revenueByCity().map((b) => b.value)).toEqual([420, 390, 195]));
  it("weeks end on Sunday, like pandas resample('W')", () => {
    expect(weekEnding("2026-11-02")).toBe("2026-11-08");
    expect(WEEKS).toEqual(["2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29", "2026-12-06"]);
    expect(revenueByWeek()).toEqual([260, 290, 120, 205, 130]);
  });
  it("misleading lab: two hand-picked weeks fall 59%", () => expect(Math.round(((120 - 290) / 290) * 100)).toBe(-59));
  it("story: Tokyo is less than half of London", () => expect(195 / 420).toBeLessThan(0.5));
  it("dashboard totals", () => {
    const all = dashboard({ city: "All", product: "All" });
    expect([all.revenue, all.orders, all.missing, all.avg]).toEqual([1005, 12, 1, 91.36]);
    expect(all.byProduct.map((b) => b.value)).toEqual([795, 210]);
    const tokyoTea = dashboard({ city: "Tokyo", product: "Tea" });
    expect([tokyoTea.revenue, tokyoTea.orders]).toEqual([40, 1]);
    const london = dashboard({ city: "London", product: "All" });
    expect([london.revenue, london.orders, london.missing]).toEqual([420, 5, 1]);
  });
});

describe("numbers quoted in the Charts lessons", () => {
  it("London is about 2.2× Tokyo; from $180 it looks 16× taller", () => expect(honestNumbers).toEqual({ london: 420, tokyo: 195, fromZero: 2.2, from180: 16 }));
});

describe("honest-chart animation bars are drawn to scale", () => {
  const len = (step: number, city: string) => String(honestSteps[step].tables[0].rows.find((r) => r.cells[0] === city)!.cells[1]).length;
  it("from $0: London ≈ 2.2× Tokyo", () => expect(len(1, "London") / len(1, "Tokyo")).toBeCloseTo(2.2, 0));
  it("from $180: London = 16× Tokyo", () => expect(len(2, "London") / len(2, "Tokyo")).toBe(16));
});
