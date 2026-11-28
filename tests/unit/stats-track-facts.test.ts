/**
 * Statistics track: re-runs every example with real Python (same NumPy/pandas/SciPy/matplotlib versions
 * as the site) and checks the outputs, then checks every number quoted in the lessons, animations and
 * widgets against those outputs or against the data.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ST } from "../../src/data/statistics";
import { hasNativePython, runNative, runNativeCharts } from "../../scripts/native-python.mts";
import { AB, abTest, amounts, COFFEE_ORDERS, LONDON_DAYS, mean, median, normCdf, rng, sampleSize, sd, waits } from "../../src/lib/statdata";
import { distLab, drawIntervals, drawMeans, extreme, F, normalAt, OBSERVED, PAIRS, pairData, shuffleDiffs, WAIT_MEAN, WAIT_SD } from "../../src/lib/statlab";
import { abNumbers, CI_EXAMPLE, distNumbers, fourMeans, hypothesisSteps, normalSteps } from "../../src/data/animations/stats";

const root = join(import.meta.dirname, "..", "..");
const out = (id: string) => {
  const [topic, part] = id.split(".");
  const t = ST[topic];
  return part === "main" ? t.main!.output : part === "challenge" ? t.challenge!.output : t.patterns[Number(part.slice(1))].s.output;
};
const all = Object.entries(ST).flatMap(([id, t]) => [
  ...(t.main ? [[`${id} main`, t.main] as const] : []),
  ...t.patterns.map((p) => [`${id}: ${p.name}`, p.s] as const),
]);

describe.skipIf(!hasNativePython())("statistics examples", () => {
  it.each(all)("%s: output and chart count match", (_, s) => {
    const r = runNativeCharts(s.code);
    expect(r.text).toBe(s.output);
    expect(r.images.length).toBe(s.images.length);
  });
  it.each(Object.entries(ST).filter(([, t]) => t.challenge))("%s challenge", (_, t) => {
    expect(runNativeCharts(t.challenge!.solution).text).toBe(t.challenge!.output);
  });
  it("the data in Python matches the data the widgets use", () => {
    const py = JSON.parse(runNative('import json\nimport pandas as pd\no = pd.read_csv("/data/coffee_orders.csv")\nd = pd.read_csv("/data/london_days.csv")\nprint(json.dumps([len(o), o["amount"].sum(), o["wait_min"].mean(), o["wait_min"].std(), d["temp_c"].corr(d["park_visitors"])]))'));
    expect(py[0]).toBe(600);
    expect(py[1]).toBeCloseTo(amounts.reduce((a, b) => a + b, 0), 6);
    expect(py[2]).toBeCloseTo(WAIT_MEAN, 10);
    expect(py[3]).toBeCloseTo(WAIT_SD, 10);
    const d = LONDON_DAYS;
    const mx = mean(d.map((x) => x.temp_c)), my = mean(d.map((x) => x.park_visitors));
    const r = d.reduce((a, x) => a + (x.temp_c - mx) * (x.park_visitors - my), 0) / Math.sqrt(d.reduce((a, x) => a + (x.temp_c - mx) ** 2, 0) * d.reduce((a, x) => a + (x.park_visitors - my) ** 2, 0));
    expect(py[4]).toBeCloseTo(r, 10);
  });
  it("normCdf matches SciPy", () => {
    const zs = [-3, -1.96, -0.5, 0, 0.3, 1, 1.645, 2.44, 3.5];
    const py = JSON.parse(runNative(`import json\nfrom scipy import stats\nprint(json.dumps([float(stats.norm.cdf(z)) for z in ${JSON.stringify(zs)}]))`));
    zs.forEach((z, i) => expect(Math.abs(normCdf(z) - py[i])).toBeLessThan(2e-7));
  });
  it("the A/B calculator matches statsmodels-style math in SciPy", () => {
    const py = JSON.parse(runNative("import json\nfrom scipy import stats\nchi2, p, dof, e = stats.chi2_contingency([[96, 2304], [131, 2249]], correction=False)\nprint(json.dumps(p))"));
    expect(Math.abs(abTest(AB.a, AB.b).p - py)).toBeLessThan(1e-6);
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
  it("distributions", () => {
    expect(out("distributions.main")).toContain(`mean:   ${F.amountMean}`);
    expect(out("distributions.main")).toContain(`median: ${F.amountMedian}`);
    expect(F.bigOrders).toBe(18);
    const big = amounts.filter((a) => a >= 30);
    expect(Math.min(...big)).toBeGreaterThanOrEqual(30);
    expect(Math.max(...big)).toBeGreaterThan(100);
    expect(out("distributions.p2")).toMatch(/0\.25\s+4\.92/); // typical orders: about $5–$8 (quartiles)
    expect(out("distributions.p2")).toMatch(/0\.75\s+8\.42/);
    expect(distNumbers).toEqual({ mean7: expect.closeTo(6.8, 9), median7: 6.5, mean8: expect.closeTo(17.95, 9), median8: 6.75 });
  });
  it("the normal curve", () => {
    expect(out("normal.main")).toContain(`mean ${F.waitMean} min, std ${F.waitSd} min`);
    expect(out("normal.main")).toContain(`within 1 std: ${F.within1}%`);
    expect(out("normal.main")).toContain(`within 2 std: ${F.within2}%`);
    expect(out("normal.main")).toContain(`within 3 std: ${F.within3}%`);
    expect(out("normal.main")).toContain(`z = ${F.z7}`);
    expect(normalSteps[3].caption).toContain(F.z7);
    expect(out("normal.p3")).toContain("amount: 96.8% within 1 std");
    const six = normalAt(6);
    expect(out("normal.p1")).toBe(`under 6 minutes: model ${(six.model * 100).toFixed(1)}%, data ${(six.data * 100).toFixed(1)}%`);
  });
  it("sampling", () => {
    expect(out("sampling.main")).toContain(`true mean (all 600): ${F.waitMean}`);
    expect(out("sampling.main")).toContain(`formula std / √n:   ${F.se30}`);
    expect(out("sampling.p2")).toContain("London-only sample: 4.47");
    expect(1 - Math.sqrt((600 - 30) / (600 - 1))).toBeLessThan(0.03); // finite-population correction under 3%
    fourMeans.forEach((m) => expect(Math.abs(m - WAIT_MEAN)).toBeLessThan(0.5));
  });
  it("confidence intervals", () => {
    expect(out("ci.main")).toContain(`sample mean:    ${CI_EXAMPLE.mean} min`);
    expect(out("ci.main")).toContain(`standard error: ${CI_EXAMPLE.se}`);
    expect(out("ci.main")).toContain("95% CI: 4.08 to 4.68 min");
    expect((CI_EXAMPLE.mean - 1.96 * CI_EXAMPLE.se).toFixed(2)).toBe("4.08");
    expect((CI_EXAMPLE.mean + 1.96 * CI_EXAMPLE.se).toFixed(2)).toBe("4.68");
    expect(out("ci.p2")).toBe("956 of 1,000 intervals contain the true mean");
    expect(1.96 * Math.sqrt((0.52 * 0.48) / 1000)).toBeCloseTo(0.031, 3);
  });
  it("correlation vs causation", () => {
    const table = out("correlation.main");
    expect(table).toMatch(new RegExp(`temp_c\\s+1\\.00\\s+${F.rTempHot}\\s+${F.rTempIced}`));
    expect(table).toMatch(new RegExp(`iced_drinks\\s+${F.rTempIced}\\s+-0\\.79\\s+1\\.00\\s+${F.rIcedPark}`));
    expect(out("correlation.p1")).toBe(`iced vs park: ${F.rIcedPark}\nafter removing temperature: -0.23`);
    expect(out("correlation.p2")).toContain("r = -0.71");
    expect(out("correlation.p2")).toContain("+ 1 festival: r = 0.79");
    expect(F.rTempHot).toBe("-0.87"); // the quiz
  });
  it("hypothesis tests", () => {
    expect(out("hypothesis.main")).toBe(`London waits ${F.observed} min longer on average\np-value: 0.586`);
    expect(hypothesisSteps[3].caption).toContain("about 0.59");
    expect(out("hypothesis.p0")).toContain("p = 0.591");
    expect(out("hypothesis.challenge")).toBe("p-value: 0.019");
    expect(out("hypothesis.p1")).toMatch(/p = 1\.\de-06/);
  });
  it("A/B tests", () => {
    expect(out("ab.main")).toBe(`A: ${F.pa}%  B: ${F.pb}%  lift: +${F.lift}%\nz = ${abNumbers.z.toFixed(2)}, p-value = ${F.abP}\n95% CI for the difference: +${F.abLow}% to +${F.abHigh}%\nB wins`);
    expect(out("ab.p0")).toContain(`p = ${F.abP}`);
    expect(out("ab.p1")).toBe("visitors per version: 6746");
    expect(F.sampleSize).toBe("6,746");
    expect(out("ab.p2")).toBe("peeking every day:  24.2% false winners\nchecking once at the end: 5.1% (expected 5%)");
    expect(out("ab.challenge")).toContain("p-value = 0.2898");
    expect(out("ab.challenge")).toContain("No clear winner yet");
    expect((5.5 - 4) / 4).toBe(0.375); // the quiz
  });
});

describe("widgets", () => {
  it("distribution lab: a $500 order moves the mean, not the median", () => {
    const a = distLab("amount", false), b = distLab("amount", true);
    expect(a.mean.toFixed(2)).toBe(F.amountMean);
    expect(b.mean.toFixed(2)).toBe("9.87");
    expect(Math.abs(b.median - a.median)).toBeLessThan(0.01);
    expect(a.bins.reduce((s, x) => s + x.count, 0)).toBe(600);
    expect(distLab("wait", false).median).toBe(median(waits));
  });
  it("sampling lab: the spread of means matches std / √n", () => {
    for (const n of [5, 30, 100]) {
      const m = drawMeans(rng(1), n, 3000);
      expect(mean(m)).toBeCloseTo(WAIT_MEAN, 1);
      expect(sd(m) / (WAIT_SD / Math.sqrt(n))).toBeGreaterThan(0.85);
      expect(sd(m) / (WAIT_SD / Math.sqrt(n))).toBeLessThan(1.1);
    }
  });
  it("CI lab: coverage is close to the chosen level", () => {
    for (const level of [0.9, 0.95, 0.99]) {
      const ivs = drawIntervals(rng(2), 40, level, 4000);
      expect(Math.abs(ivs.filter((i) => i.hit).length / 4000 - level)).toBeLessThan(0.025);
    }
  });
  it("correlation lab: r values and verdicts", () => {
    expect(PAIRS.map((p) => pairData(p.id).r.toFixed(2))).toEqual([F.rTempHot, F.rTempIced, F.rIcedPark]);
    expect(PAIRS.find((p) => p.id === "iced-park")!.causal).toBe("no");
    expect(pairData("temp-hot").points).toHaveLength(30);
  });
  it("permutation lab agrees with the Python result in the long run", () => {
    expect(OBSERVED.toFixed(3)).toBe("0.205");
    const d = shuffleDiffs(rng(9), 20000);
    expect(Math.abs(d.filter(extreme).length / d.length - 0.598)).toBeLessThan(0.015);
  });
  it("A/B calculator: sample size and verdict", () => {
    expect(sampleSize(0.04, 0.05)).toBe(6746);
    expect(abTest({ visitors: 2400, orders: 96 }, { visitors: 2380, orders: 110 }).p).toBeCloseTo(0.2898, 4);
    expect(COFFEE_ORDERS).toHaveLength(600);
  });
});
