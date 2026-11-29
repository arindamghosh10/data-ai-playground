/**
 * Math for ML track: re-runs every example with real Python (same NumPy/pandas/matplotlib versions as
 * the site) and checks every number quoted in the lessons, animations and widgets.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MT } from "../../src/data/mathml";
import { hasNativePython, runNative, runNativeCharts } from "../../scripts/native-python.mts";
import { bayes, cosine, CUSTOMERS, descend, DRINKS, FRAUD, grad, LEARNING_RATES, loss, loyalty, MF, recommend, revenue, revenueSlope, secantSlope, softmax, W_BEST, XS, YS } from "../../src/lib/mathlab";
import { derivativesSteps, fraudNumbers, gdPath, probabilitySteps, secants, vectorNumbers } from "../../src/data/animations/mathml";

const root = join(import.meta.dirname, "..", "..");
const out = (id: string) => {
  const [topic, part] = id.split(".");
  const t = MT[topic];
  return part === "main" ? t.main!.output : part === "challenge" ? t.challenge!.output : t.patterns[Number(part.slice(1))].s.output;
};
const all = Object.entries(MT).flatMap(([id, t]) => [
  ...(t.main ? [[`${id} main`, t.main] as const] : []),
  ...t.patterns.map((p) => [`${id}: ${p.name}`, p.s] as const),
]);

describe.skipIf(!hasNativePython())("math examples", () => {
  it.each(all)("%s: output and chart count match", (_, s) => {
    const r = runNativeCharts(s.code);
    expect(r.text).toBe(s.output);
    expect(r.images.length).toBe(s.images.length);
  });
  it.each(Object.entries(MT).filter(([, t]) => t.challenge))("%s challenge", (_, t) => {
    expect(runNativeCharts(t.challenge!.solution).text).toBe(t.challenge!.output);
  });
  it("Python's data for gradient descent matches the widget's", () => {
    const py = JSON.parse(runNative('import json\nimport pandas as pd\nd = pd.read_csv("/data/london_days.csv")\nprint(json.dumps([d["temp_c"].tolist(), d["iced_drinks"].tolist()]))'));
    expect(py).toEqual([XS, YS]);
  });
});

describe("chart images exist and are real PNGs", () => {
  it.each(all.flatMap(([n, s]) => s.images.map((img) => [n, img])))("%s → %s", (_, img) => {
    const file = join(root, "public", img);
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file).subarray(1, 4).toString()).toBe("PNG");
  });
});

describe("numbers quoted in the lessons", () => {
  it("vectors", () => {
    expect(out("vectors.main")).toBe(`you + latte: [8 6]\n2 × latte:   [6 8]\ndot product: ${vectorNumbers.dot}\nyour length: 5.39\ncosine similarity: ${MF.cosYouLatte}`);
    expect(out("vectors.p0").split("\n")[0]).toMatch(/^Flat white\s+0\.997$/);
    expect(recommend([5, 2])[0].name).toBe("Flat white");
    expect(out("vectors.p1")).toContain(`Ana–Chen: ${MF.anaChen}`);
    expect(out("vectors.p1")).toContain(`Ana–Dara: ${MF.anaDara}`);
    expect(out("vectors.challenge")).toBe("32");
    expect(1 * 3 + 2 * 4).toBe(11); // quiz
    expect(DRINKS.map((d) => cosine([5, 2], d.v).toFixed(3))).toContain("0.854");
  });
  it("matrices", () => {
    expect(out("matrices.main")).toBe("shape: (4, 3)\nloyalty scores: [26.65  9.   22.6   9.5 ]\nAna by hand: 26.65");
    expect(MF.loyalty).toEqual(["26.65", "9", "22.6", "9.5"]);
    expect(loyalty()).toHaveLength(CUSTOMERS.length);
  });
  it("slopes and derivatives", () => {
    expect(secants.map((s) => s.slope.toFixed(2))).toEqual(["60.00", "78.00", "79.80", "79.98"]);
    expect(out("derivatives.main")).toContain("h = 1      slope ≈ 60.00");
    expect(out("derivatives.main")).toContain("exact derivative at $3: 80");
    expect(revenueSlope(5)).toBe(0);
    expect(revenue(5)).toBe(500);
    expect(revenue(3)).toBe(420);
    expect(out("derivatives.p1")).toBe("best price: 5.0 · revenue: 500.0\nslope there: 0.0");
    expect(out("derivatives.challenge")).toBe("exact derivative at $7: -80");
    expect(derivativesSteps[2].caption).toContain("80");
    expect(secantSlope(revenue, 3, 1e-6)).toBeCloseTo(80, 4);
  });
  it("gradients", () => {
    expect(out("gradients.main")).toContain(`step 20: w = ${MF.wBest}`);
    expect(out("gradients.main")).toContain(`exact best w: ${MF.wBest}`);
    expect(out("gradients.main")).toContain("loss = 30.5"); // "about 30"
    expect(descend(LEARNING_RATES.good, 20)[20].toFixed(3)).toBe(MF.wBest);
    expect(out("gradients.p0")).toBe(`learning rate 0.0005: w after 20 steps = ${descend(0.0005, 20)[20].toFixed(3)}\nlearning rate 0.003 : w after 20 steps = ${MF.wBest}\nlearning rate 0.0048: w after 20 steps = ${descend(0.0048, 20)[20].toFixed(3)}`);
    expect(Number(MF.stableLimit)).toBeLessThan(0.0048); // 0.0048 is just above the stability limit
    expect(Number(MF.stableLimit)).toBeGreaterThan(0.003);
    expect(gdPath[1].toFixed(3)).toBe("3.759");
    expect(Math.abs(grad(W_BEST))).toBeLessThan(1e-9);
    expect(loss(W_BEST)).toBeCloseTo(30.49, 2);
    expect(out("gradients.challenge")).toContain("step 20: w = 2.447"); // 0.0002: not close yet
  });
  it("probability", () => {
    expect(out("probability.main")).toBe(`flagged: ${MF.flagged}.0\nof which fraud: 95.0\nP(fraud | flagged) = ${MF.posterior}%`);
    expect(out("probability.p0")).toBe("P(flagged) = 0.0590\nP(fraud | flagged) = 0.1610");
    expect(out("probability.challenge")).toContain("P(fraud | flagged) = 49.0%");
    expect(fraudNumbers).toMatchObject({ fraud: 100, caught: 95, falseAlarms: 495, missed: 5 });
    expect(probabilitySteps[2].caption).toContain("16.1%");
    const disease = (0.99 * 0.001) / (0.99 * 0.001 + 0.01 * 0.999); // quiz: under 10%
    expect(disease).toBeLessThan(0.1);
    expect(Math.round(100000 * 0.001 * 0.99)).toBe(99);
    expect(Math.round(100000 * 0.999 * 0.01)).toBe(999);
    expect(-Math.log(0.1)).toBeCloseTo(2.3, 1);
    expect(-Math.log(0.9)).toBeCloseTo(0.1, 1);
    expect(softmax([2, 1, 0.1]).map((p) => p.toFixed(3))).toEqual(["0.659", "0.242", "0.099"]);
    expect(out("probability.p2")).toContain("[0.659 0.242 0.099]");
    expect(bayes({ ...FRAUD, falseAlarm: 0.01 }).posterior.toFixed(3)).toBe("0.490");
  });
});
