/**
 * Machine learning track: re-runs every example with real Python (same scikit-learn/pandas versions as the
 * site), checks every number quoted in the lessons, animations and widgets, and checks the small TypeScript
 * algorithms behind the widgets against scikit-learn.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MLF, MLT } from "../../src/data/ml";
import { hasNativePython, runNative, runNativeCharts } from "../../scripts/native-python.mts";
import { MEMBERS, MEMBER_FEATURES, STORE_DAYS } from "../../src/lib/mldata";
import { bestSplit, confusion, growTree, kfold, linreg, polyfit, polyval, r2, shuffled, sigmoid, split, type Tree } from "../../src/lib/mllab";
import * as A from "../../src/data/animations/ml";
import * as Wd from "../../src/lib/mlwidgets";

const root = join(import.meta.dirname, "..", "..");
const out = (id: string) => {
  const [topic, part] = id.split(".");
  const t = MLT[topic];
  return part === "main" ? t.main!.output : part === "challenge" ? t.challenge!.output : t.patterns[Number(part.slice(1))].s.output;
};
const all = Object.entries(MLT).flatMap(([id, t]) => [
  ...(t.main ? [[`${id} main`, t.main] as const] : []),
  ...t.patterns.map((p) => [`${id}: ${p.name}`, p.s] as const),
]);
const lesson = (slug: string) => readFileSync(join(root, "src/content/topics/ml", `${slug}.mdx`), "utf8");
const X = MEMBERS.map((m) => MEMBER_FEATURES.map((f) => m[f]));
const Y = MEMBERS.map((m) => m.churned);

describe.skipIf(!hasNativePython())("ML examples (scikit-learn)", { timeout: 60_000 }, () => {
  it.each(all)("%s: output and chart count match", (_, s) => {
    const r = runNativeCharts(s.code);
    expect(r.text).toBe(s.output);
    expect(r.images.length).toBe(s.images.length);
  });
  it.each(Object.entries(MLT).filter(([, t]) => t.challenge))("%s challenge", (_, t) => {
    expect(runNativeCharts(t.challenge!.solution).text).toBe(t.challenge!.output);
  });
  it("Python reads the same members and store days as the widgets", () => {
    const py = JSON.parse(runNative('import json\nimport pandas as pd\nm = pd.read_csv("/data/members.csv")\nd = pd.read_csv("/data/store_days.csv")\nprint(json.dumps([m.to_dict("records"), d.to_dict("records")]))'));
    expect(py[0]).toEqual(MEMBERS);
    expect(py[1]).toEqual(STORE_DAYS);
  });
  it("the TypeScript tree matches scikit-learn's (same splits and counts)", () => {
    const py = runNative(`import pandas as pd\nfrom sklearn.tree import DecisionTreeClassifier\nm = pd.read_csv("/data/members.csv")\nX = m[${JSON.stringify([...MEMBER_FEATURES])}]\nt = DecisionTreeClassifier(max_depth=2, random_state=0).fit(X, m["churned"]).tree_\nprint([round(float(v), 3) for v in t.threshold], [int(v) for v in t.n_node_samples])`);
    const tr = A.tree2, L = tr.left as Extract<Tree, { leaf: false }>, R = tr.right as Extract<Tree, { leaf: false }>;
    expect(py).toBe(`[${tr.t}, ${L.t}, -2.0, -2.0, ${R.t}, -2.0, -2.0] [360, ${L.n}, ${(L.left as Tree).n}, ${(L.right as Tree).n}, ${R.n}, ${(R.left as Tree).n}, ${(R.right as Tree).n}]`);
  });
  it("the TypeScript least squares matches LinearRegression", () => {
    const py = runNative('import pandas as pd\nfrom sklearn.linear_model import LinearRegression\nd = pd.read_csv("/data/store_days.csv")\nd["weekend"] = (d["weekday"] >= 5).astype(int)\nm = LinearRegression().fit(d[["temp_c", "weekend", "promo", "rain_mm"]], d["cups"])\nprint(round(float(m.intercept_), 6), [round(float(c), 6) for c in m.coef_])');
    const [b0, ...b] = py.replace(/[[\],]/g, " ").trim().split(/\s+/).map(Number);
    expect(A.linW[0]).toBeCloseTo(b0, 5);
    A.linW.slice(1).forEach((w, i) => expect(w).toBeCloseTo(b[i], 5));
  });
  it("the widgets' scaling matches StandardScaler", () => {
    const py = runNative('import pandas as pd\nfrom sklearn.preprocessing import StandardScaler\nm = pd.read_csv("/data/members.csv")\ncols = ["visits", "avg_spend", "days_since_visit", "tenure_months"]\ns = StandardScaler().fit(m[cols])\nprint([round(float(v), 6) for v in s.transform(pd.DataFrame([[2, 9.5, 28, 4]], columns=cols))[0]])');
    const v = py.replace(/[[\]]/g, "").split(",").map(Number);
    A.scaledNew.forEach((x, i) => expect(x).toBeCloseTo(v[i], 5));
  });
});

describe("chart images exist and are real PNGs", () => {
  it.each(all.flatMap(([n, s]) => s.images.map((img) => [n, img])))("%s → %s", (_, img) => {
    const file = join(root, "public", img);
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file).subarray(1, 4).toString()).toBe("PNG");
  });
});

describe("data", () => {
  it("members: 360 rows, 23% churned, three cities", () => {
    expect(MEMBERS).toHaveLength(360);
    expect((Y.reduce((a, b) => a + b, 0) / 360).toFixed(3)).toBe("0.233");
    expect(new Set(MEMBERS.map((m) => m.city))).toEqual(new Set(["London", "New York", "Tokyo"]));
    expect(out("split.main")).toContain("churn rate: train 0.233 · test 0.233");
  });
  it("store days: 240 rows", () => expect(STORE_DAYS).toHaveLength(240));
});

describe("numbers quoted in the lessons", () => {
  it("what is ML", () => {
    expect(MLF.ruleAcc).toBe("0.836");
    expect(MLF.learnedAcc).toBe("0.844");
    expect(Number(MLF.learnedAcc)).toBeGreaterThan(Number(MLF.ruleAcc));
    expect(A.learnedSplit.t).toBe(17.5);
    expect(A.splitSides).toEqual({ left: { n: 290, churned: 35 }, right: { n: 70, churned: 49 } });
    expect(A.whatisSteps[0].tables[0].rows.filter((r) => r.state === "out")).toHaveLength(1); // the rule is wrong once in the sample
    expect(Wd.SCENARIOS.map((s) => s.kind)).toEqual(["regression", "classification", "clustering", "rules", "classification", "rules"]);
  });
  it("linear regression", () => {
    expect(out("linreg.main")).toBe(`temp_c   +${MLF.temp} cups\nweekend  +${MLF.weekend} cups\npromo    +${MLF.promo} cups\nrain_mm  -${MLF.rain} cups\nintercept: ${MLF.intercept}\nR²: ${MLF.linR2}`);
    expect(Math.round(Number(MLF.weekend))).toBe(55); // quiz
    expect(Number(MLF.linR2).toFixed(2)).toBe("0.72"); // quiz
    expect(A.linregSteps[2].caption).toContain("≈ 207 cups");
    expect(A.linregSteps[3].caption).toContain("72%");
    const [b0, b1] = Wd.LINE_BEST;
    expect(Wd.lineMse(b0, b1)).toBeLessThan(Wd.lineMse(b0 + 0.5, b1));
    expect(Wd.lineMse(b0, b1)).toBeLessThan(Wd.lineMse(b0, b1 + 0.05));
  });
  it("logistic regression", () => {
    expect(MLF.logAcc).toBe("0.833");
    expect(MLF.baseline).toBe("0.767");
    expect([MLF.caught05, MLF.caught03, MLF.churners]).toEqual(["9", "13", "21"]);
    expect(out("logreg.p0")).toContain("0.119), np.float64(0.5), np.float64(0.881)");
    expect([sigmoid(-2), sigmoid(-0.5), sigmoid(0.8), sigmoid(2.5)].map((p) => p.toFixed(2))).toEqual(["0.12", "0.38", "0.69", "0.92"]);
    expect(-Math.log(0.9)).toBeCloseTo(0.1, 1); // log loss in the lesson
    expect(-Math.log(0.1)).toBeCloseTo(2.3, 1);
    expect(2 / 60).toBeCloseTo(0.03, 2); // interview: act when p > about 0.03
    const a = Wd.churnScore(3, 25, 0), b = Wd.churnScore(15, 3, 1);
    expect(a.p).toBeGreaterThan(0.5);
    expect(b.p).toBeLessThan(0.05);
    expect(sigmoid(a.z)).toBeCloseTo(a.p, 12);
  });
  it("decision trees", () => {
    expect(MLF.treeSplit).toBe("18.5");
    expect(out("trees.main")).toContain("visits <= 3.5");
    expect(MLF.treeAcc).toBe("0.789");
    expect(out("trees.p1")).toContain("depth None train 1.000  test 0.756"); // quiz 3 and the mistakes
    expect(MLF.oneTree).toBe("0.756");
    expect(lesson("decision-trees")).toContain("days_since_visit > 18.5");
    expect(A.treesSteps[3].caption).toContain("59% churn");
    const lines = Wd.treeLines(Wd.treeAt(2).tree);
    expect(lines.filter((l) => l.leaf)).toHaveLength(4);
  });
  it("forests and boosting", () => {
    expect([MLF.oneTree, MLF.forest, MLF.boost]).toEqual(["0.756", "0.822", "0.822"]);
    expect((1 / 90).toFixed(3)).toBe("0.011");
    expect(A.forestVotes).toHaveLength(5);
    expect(A.forestAverage.toFixed(2)).toBe("0.66");
    expect(Math.min(...A.forestVotes)).toBeLessThan(0.5); // "trees disagree"
    expect(Math.max(...A.forestVotes)).toBeGreaterThan(0.5);
    const f = Wd.forestAt(Wd.FOREST_MAX);
    expect(f.test).toBeGreaterThan(Wd.singleDeepTree()); // the widget shows the forest beating one deep tree
  });
  it("clustering", () => {
    expect(MLF.segSizes).toBe("117, 140, 103");
    expect(out("clustering.main")).toMatch(/0 +2\.4 +38\.8\n1 +5\.4 +8\.9\n2 +15\.1 +6\.0/);
    expect(MLF.silhouette3).toBe("0.663");
    const sil = [...out("clustering.p2").matchAll(/silhouette ([\d.]+)/g)].map((m) => Number(m[1]));
    expect(Math.max(...sil)).toBe(Number(MLF.silhouette3)); // best at k = 3
    expect(A.kmSteps.done).toBe(true);
    expect(A.kmSteps.l1).toEqual([0, 1, 2, 0, 1, 2, 0, 1, 2]);
  });
  it("overfitting", () => {
    const last = MLF.depthRows[MLF.depthRows.length - 1];
    expect(last).toEqual({ depth: "None", train: "1.000", test: "0.756", gap: "0.244" });
    const tests = MLF.depthRows.map((d) => Number(d.test));
    expect(Math.max(...tests)).toBe(0.811); // depth 6 is highlighted as the best
    expect(MLF.depthRows.find((d) => d.test === "0.811")!.depth).toBe("6");
    const gaps = MLF.depthRows.map((d) => Number(d.gap));
    expect(gaps.slice(2)).toEqual([...gaps.slice(2)].sort((a, b) => a - b)); // the gap grows with depth
    expect(out("overfitting.p1")).toContain("alpha 0.1     test error 10.5 cups");
    expect(out("overfitting.p2")).toContain("min_samples_leaf 1   train 1.000");
    const p1 = Wd.polyAt(1), p2 = Wd.polyAt(2), p9 = Wd.polyAt(9);
    expect(p2.test).toBeLessThan(p1.test);
    expect(p9.train).toBeLessThan(p2.train);
    expect(p9.test).toBeGreaterThan(2 * p9.train);
  });
  it("train/test split", () => {
    expect([MLF.trainN, MLF.testN, MLF.splitTrain, MLF.splitTest]).toEqual(["270", "90", "1.0", "0.756"]);
    expect(A.splitMembers.filter((m) => m.churned)).toHaveLength(3);
    expect(shuffled(10, 4)).toEqual(A.splitOrder);
    expect(Wd.splitAt(0.25, 1).train).toBe(1);
  });
  it("cross-validation", () => {
    expect(MLF.folds).toEqual(["0.764", "0.917", "0.833", "0.833", "0.931"]);
    expect(MLF.folds[0]).toBe(MLF.folds.reduce((a, b) => (Number(b) < Number(a) ? b : a))); // "range from folds[0] to folds[4]"
    expect(MLF.folds[4]).toBe(MLF.folds.reduce((a, b) => (Number(b) > Number(a) ? b : a)));
    expect([MLF.cvMean, MLF.cvStd]).toEqual(["0.856", "0.061"]);
    expect(kfold(360, 5).every((f) => f.test.length === 72)).toBe(true);
    expect(new Set(kfold(360, 5).flatMap((f) => f.test)).size).toBe(360); // every row tested exactly once
  });
  it("evaluation metrics", () => {
    expect(MLF.cm).toEqual([66, 3, 12, 9]);
    expect([MLF.precision, MLF.recall, MLF.f1, MLF.auc]).toEqual(["0.75", "0.429", "0.545", "0.845"]);
    expect([MLF.recall03, MLF.precision03]).toEqual(["0.619", "0.619"]);
    expect(A.metricsSteps[1].caption).toContain("= 0.833");
    expect((15 / 20).toFixed(2)).toBe("0.75"); // quiz 1
    expect(15 / 30).toBe(0.5); // quiz 2
    const c = confusion([1, 1, 0, 0], [0.9, 0.2, 0.6, 0.1]);
    expect(c).toMatchObject({ tp: 1, fn: 1, fp: 1, tn: 1, precision: 0.5, recall: 0.5 });
    const lo = Wd.metricsAt(0.3), hi = Wd.metricsAt(0.7);
    expect(lo.recall).toBeGreaterThan(hi.recall);
    expect(lo.precision).toBeLessThan(hi.precision);
  });
  it("feature engineering", () => {
    expect([MLF.rawR2, MLF.engR2, MLF.forestR2]).toEqual(["0.414", "0.821", "0.692"]);
    expect(Number(MLF.forestR2)).toBeGreaterThan(Number(MLF.rawR2));
    expect(Wd.featureR2(["weekend", "temp", "temp2", "rain", "promo"])).toBeGreaterThan(0.85); // widget's "excellent"
    expect(Wd.featureR2(["weekday", "temp", "rain", "promo"])).toBeLessThan(0.85);
    expect(Wd.featureR2([])).toBeLessThanOrEqual(0);
  });
  it("pipelines", () => {
    expect([MLF.pipeMean, MLF.pipeStd, MLF.pipeP]).toEqual(["0.842", "0.049", "0.83"]);
    expect(Wd.PIPE_START).not.toEqual(Wd.PIPE_STEPS);
    expect([...Wd.PIPE_START].sort()).toEqual([...Wd.PIPE_STEPS].sort());
  });
});

describe("TypeScript ML helpers", () => {
  it("least squares recovers an exact line", () => {
    const w = linreg([[1], [2], [3], [4]], [3, 5, 7, 9]);
    expect(w[0]).toBeCloseTo(1, 6);
    expect(w[1]).toBeCloseTo(2, 6);
    expect(r2([3, 5, 7, 9], [3, 5, 7, 9])).toBe(1);
  });
  it("polynomial fit through points", () => {
    const xs = [-1, -0.5, 0, 0.5, 1], ys = xs.map((x) => 2 - x + 3 * x * x);
    const w = polyfit(xs, ys, 2);
    expect(polyval(w, 0.25)).toBeCloseTo(2 - 0.25 + 3 * 0.0625, 6);
  });
  it("split sizes and determinism", () => {
    const s = split(360, 0.25, 1);
    expect([s.train.length, s.test.length]).toEqual([270, 90]);
    expect(split(360, 0.25, 1)).toEqual(s);
  });
  it("the best split separates a perfectly separable column", () => {
    const Xs = [[1], [2], [3], [10], [11]], ys = [0, 0, 0, 1, 1];
    expect(bestSplit(Xs, ys, [0, 1, 2, 3, 4], [0])).toMatchObject({ f: 0, t: 6.5, score: 0 });
    expect(growTree(Xs, ys, [0, 1, 2, 3, 4], 3)).toMatchObject({ leaf: false, t: 6.5 });
  });
  it("tree feature indexes line up with the member features", () => {
    expect(MEMBER_FEATURES[A.tree2.f]).toBe("days_since_visit");
    expect(X[0]).toHaveLength(MEMBER_FEATURES.length);
  });
});
