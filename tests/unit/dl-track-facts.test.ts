/**
 * Deep learning track: re-runs every example with real Python (the same NumPy/pandas/scikit-learn as the
 * site), checks every number quoted in the lessons, animations and widgets, and checks the TypeScript math
 * behind the widgets (forward/backward pass, convolution, embeddings, attention) against the Python code.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DL_SOURCES, DLF, DLT, TORCH_LOOP } from "../../src/data/dl";
import { hasNativePython, runNative, runNativeCharts } from "../../scripts/native-python.mts";
import { BASKETS, ICED, ITEMS, SEVEN, TASTE } from "../../src/lib/dldata";
import { ACTS, attention, BP, conv2d, embeddings2d, initNet, KERNELS, maxPool, nearestItems, paramCount, predict, SENTENCE, softmax, train } from "../../src/lib/dllab";
import * as A from "../../src/data/animations/dl";
import * as Wd from "../../src/lib/dlwidgets";

const root = join(import.meta.dirname, "..", "..");
const all = Object.entries(DLT).flatMap(([id, t]) => [
  ...(t.main ? [[`${id} main`, t.main] as const] : []),
  ...t.patterns.map((p) => [`${id}: ${p.name}`, p.s] as const),
]);
const lesson = (slug: string) => readFileSync(join(root, "src/content/topics/dl", `${slug}.mdx`), "utf8");
const pyList = (s: string) => s.replace(/[[\]]/g, " ").trim().split(/[\s,]+/).map(Number);
const SLUGS = ["the-neuron", "layers", "activation-functions", "gradient-descent", "backpropagation", "training-loop", "embeddings", "cnns", "transformers"];

describe.skipIf(!hasNativePython())("DL examples (NumPy and scikit-learn)", { timeout: 120_000 }, () => {
  it.each(all)("%s: output and chart count match", (_, s) => {
    const r = runNativeCharts(s.code);
    expect(r.text).toBe(s.output);
    expect(r.images.length).toBe(s.images.length);
  });
  it.each(Object.entries(DLT).filter(([, t]) => t.challenge))("%s challenge", (_, t) => {
    expect(runNativeCharts(t.challenge!.solution).text).toBe(t.challenge!.output);
  });
  it("Python reads the same customers, tastings and baskets as the widgets", () => {
    const py = JSON.parse(runNative('import json\nimport pandas as pd\nprint(json.dumps([pd.read_csv(f"/data/{n}.csv").to_dict("records") for n in ["iced", "taste", "baskets"]]))'));
    expect(py[0]).toEqual(ICED);
    expect(py[1]).toEqual(TASTE);
    expect(py[2]).toEqual(BASKETS);
  });
  it("the TypeScript forward and backward pass matches the NumPy backprop example", () => {
    const py = runNative(`${DL_SOURCES.backprop.main!.split("# Forward")[0]}h = sigmoid(W1 @ x)\np = sigmoid(W2 @ h)\nd = (p - y) * W2 * h * (1 - h)\nimport json\nprint(json.dumps([h.tolist(), [float(p)], ((p - y) * h).tolist(), np.outer(d, x).ravel().tolist()]))`);
    const [h, p, g2, g1] = JSON.parse(py) as number[][];
    const bp = A.bp;
    bp.h.forEach((v, i) => expect(v).toBeCloseTo(h[i], 10));
    expect(bp.p).toBeCloseTo(p[0], 10);
    bp.g.gW[1][0].forEach((v, i) => expect(v).toBeCloseTo(g2[i], 10));
    bp.g.gW[0].flat().forEach((v, i) => expect(v).toBeCloseTo(g1[i], 10));
  });
  it("the TypeScript convolution and pooling match NumPy on the widget's 7", () => {
    for (const id of ["vertical", "horizontal"] as const) {
      const py = runNative(`import numpy as np\nimg = np.array(${JSON.stringify(SEVEN)})\nk = np.array(${JSON.stringify(KERNELS[id].k)})\nout = np.array([[(img[i:i + 3, j:j + 3] * k).sum() for j in range(6)] for i in range(6)])\nprint(out.ravel().tolist(), out.reshape(3, 2, 3, 2).max(axis=(1, 3)).ravel().tolist())`);
      const [o, p] = py.split("] [").map(pyList);
      const ts = conv2d(SEVEN, KERNELS[id].k);
      expect(ts.flat()).toEqual(o);
      expect(maxPool(ts).flat()).toEqual(p);
    }
  });
  it("the TypeScript embeddings give the same neighbors as the Python ones", () => {
    const py = runNative(`${DL_SOURCES.embeddings.main!.split("def similar")[0]}import json\nsims = (emb @ emb.T) / np.outer(np.linalg.norm(emb, axis=1), np.linalg.norm(emb, axis=1))\nprint(json.dumps({i: sims[i].drop(i).nlargest(3).index.tolist() for i in items}))`);
    const neighbors = JSON.parse(py) as Record<string, string[]>;
    expect(Object.keys(neighbors).sort()).toEqual([...ITEMS].sort());
    for (const item of ITEMS) {
      // Ties (similarity 1.0 within a group) can come in any order, so compare the top-3 as sets of similarities.
      const ts = nearestItems(item).map((n) => n.name);
      const E = embeddings2d(), v = (n: string) => E.find((e) => e.name === n)!.v;
      const cos = (a: number[], b: number[]) => (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b));
      const sims = (names: string[]) => names.map((n) => cos(v(item), v(n)).toFixed(2)).sort();
      expect(sims(ts)).toEqual(sims(neighbors[item]));
    }
  });
  it("the TypeScript attention matches NumPy for every word", () => {
    const py = runNative(`${DL_SOURCES.transformers.main!.split("it = ")[0]}print(weights.ravel().tolist())`);
    const w = pyList(py);
    SENTENCE.forEach((word, i) => attention(word).forEach((v, j) => expect(v).toBeCloseTo(w[i * 8 + j], 10)));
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
  it("iced orders: 200 customers, warm and sunny means iced", () => {
    expect(ICED).toHaveLength(200);
    const rate = ICED.filter((d) => d.iced).length / 200;
    expect(rate).toBeGreaterThan(0.3);
    expect(rate).toBeLessThan(0.6);
  });
  it("tastings: 300, liked ones in the sweet spot", () => {
    expect(TASTE).toHaveLength(300);
    expect((TASTE.filter((d) => d.liked).length / 300).toFixed(2)).toBe("0.25");
  });
  it("baskets: 400, 14 menu items", () => {
    expect(new Set(BASKETS.map((b) => b.basket)).size).toBe(400);
    expect(ITEMS).toHaveLength(14);
  });
});

describe("numbers quoted in the lessons", () => {
  it("every lesson exists and quotes facts, not typed numbers, for its results", () => {
    for (const s of SLUGS) expect(lesson(s)).toContain("DLF");
  });
  it("the neuron", () => {
    expect([DLF.neuronAcc, DLF.neuronB, DLF.ringNeuron, DLF.ringNo]).toEqual(["0.905", "-0.43", "0.75", "0.75"]);
    expect(DLF.neuronW).toEqual(["3.9", "1.47"]);
    expect(Wd.TRAINED).toEqual({ wTemp: Number(DLF.neuronW[0]), wSun: Number(DLF.neuronW[1]), bias: Number(DLF.neuronB) });
    expect(Wd.neuronScore(Wd.TRAINED.wTemp, Wd.TRAINED.wSun, Wd.TRAINED.bias).acc.toFixed(3)).toBe(DLF.neuronAcc);
    expect(Wd.neuronScore(1, -1, 0).acc).toBeLessThan(0.88); // the widget's start is a poor neuron
    expect(A.neuronRows.filter((r) => (r.p >= 0.5) !== (r.d.iced === 1))).toHaveLength(1); // one miss in the sample
    expect([DLF.handZ, DLF.handP]).toEqual(["3.6", "0.973"]);
    expect(0.5 * 2 - 1 * 1 + 0.3).toBeCloseTo(0.3, 10); // quiz 1
  });
  it("layers", () => {
    expect([DLF.oneNeuron, DLF.hidden8]).toEqual(["0.747", "0.893"]);
    const w = Object.fromEntries(DLF.widths.map((r) => [r.n, r]));
    expect([w["4"].acc, w["32"].acc, w["32"].weights]).toEqual(["0.920", "0.853", "129"]);
    DLF.widths.forEach((r) => expect(paramCount([2, Number(r.n), 1])).toBe(Number(r.weights)));
    expect(paramCount([2, 8, 1])).toBe(33); // interview
    expect(DLT.layers.challenge!.output).toContain(w["4"].acc.replace(/0$/, ""));
    expect(Wd.layersNet(1).acc).toBeLessThan(0.8);
    expect(Wd.layersNet(8).acc).toBeGreaterThan(0.9);
  });
  it("activation functions", () => {
    expect(DLF.collapse).toBe("-0.963");
    expect(DLF.actRows).toEqual([{ act: "identity", acc: "0.720" }, { act: "relu", acc: "0.933" }, { act: "tanh", acc: "0.893" }]);
    expect(DLF.sig10).toBe((0.25 ** 10).toFixed(7));
    expect(Math.max(...Array.from({ length: 201 }, (_, i) => ACTS.sigmoid.d(-5 + i / 20)))).toBeCloseTo(0.25, 10);
    expect(softmax([2, 1, 0.1]).map((v) => v.toFixed(3))).toEqual(["0.659", "0.242", "0.099"]);
    expect(DLT.activations.patterns[3].s.output).toContain("0.659 0.242 0.099");
  });
  it("gradient descent", () => {
    expect(DLF.batches).toEqual([{ batch: "200", updates: "10", loss: "0.573" }, { batch: "32", updates: "70", loss: "0.349" }, { batch: "1", updates: "2000", loss: "0.217" }]);
    expect(Math.ceil(200 / 32)).toBe(7); // "7 per epoch"
    expect(DLF.optim.map((o) => o.loss)).toEqual(["0.618", "0.522", "0.501"]);
    expect(DLF.lrs).toEqual([{ lr: "0.0001", loss: "0.823" }, { lr: "0.01", loss: "0.522" }, { lr: "0.5", loss: "0.270" }, { lr: "10.0", loss: "8.200" }]);
    expect(1000 / 50).toBe(20); // quiz 1
    const end = (h: number[]) => h[h.length - 1];
    expect(end(Wd.optimizerRun(["adam", 0.1]))).toBeLessThan(end(Wd.optimizerRun(["sgd", 0.01])));
    expect(end(Wd.optimizerRun(["sgd", 0.001]))).toBeGreaterThan(0.6); // "barely moves"
  });
  it("backpropagation", () => {
    expect([DLF.bpP, DLF.bpLoss, DLF.bpAfter, DLF.bpNumeric, DLF.bp20]).toEqual(["0.405", "0.903", "0.68", "-0.1483", "0.065"]);
    expect(A.bp.p.toFixed(3)).toBe(DLF.bpP);
    expect(A.bp.loss.toFixed(3)).toBe(DLF.bpLoss);
    expect(A.bp.lossAfter.toFixed(2)).toBe(DLF.bpAfter);
    expect(A.bp.g.gW[0][0][0].toFixed(4)).toBe(DLF.bpNumeric);
    expect(A.bp.h.map((v) => v.toFixed(3))).toEqual(["0.475", "0.858"]);
    expect(BP.lr).toBe(0.5);
    expect(A.bp.g.gW[1][0].every((g) => g < 0)).toBe(true); // "both are negative"
  });
  it("training loop", () => {
    expect(DLF.epochs.map((e) => e.epoch)).toEqual(["100", "200", "300", "400", "500"]);
    expect([DLF.epochs[0].val, DLF.bestVal, DLF.bestEpoch]).toEqual(["0.325", "0.185", "490"]);
    expect([DLF.stoppedAt, DLF.stopAcc, DLF.valAcc]).toEqual(["66", "0.933", "0.947"]);
    expect(TORCH_LOOP.code.split("\n")).toHaveLength(TORCH_LOOP.whys.length);
    expect(TORCH_LOOP.code).toContain("lr=0.1");
    expect(TORCH_LOOP.code).toContain("range(500)");
    const over = Wd.loopRun(0.2), slow = Wd.loopRun(0.01);
    expect(over.val[over.val.length - 1]).toBeGreaterThan(over.val[over.best] + 0.03); // the widget shows overfitting
    expect(slow.best).toBe(Wd.LOOP_EPOCHS); // still improving at the end
    expect(Wd.earlyStop(over.val, 20).stop).toBeLessThan(Wd.LOOP_EPOCHS);
    expect(Wd.earlyStop([3, 2, 1, 1.5, 1.6, 1.7], 3)).toEqual({ stop: 5, best: 2 });
  });
  it("embeddings", () => {
    expect(DLF.espresso).toBe("'cappuccino': 1.0, 'flat white': 1.0, 'croissant': 0.98");
    expect(DLF.muffin).toBe("'cookie': 1.0, 'latte': 0.87, 'hot chocolate': 0.87");
    expect(new Set(nearestItems("espresso").map((n) => n.name))).toEqual(new Set(["cappuccino", "flat white", "croissant"]));
    expect(nearestItems("espresso").map((n) => n.sim.toFixed(2))).toEqual(["1.00", "1.00", "0.98"]);
    expect(DLT.embeddings.patterns[0].s.output).toContain("one-hot length: 14");
    expect(10_000 * 300).toBe(3_000_000); // quiz 3
    expect(new Set(Wd.embeddingGroups().flatMap((g) => g.names))).toEqual(new Set(ITEMS));
  });
  it("CNNs", () => {
    expect([DLF.digitAcc, DLF.digitN, DLF.denseWeights, DLF.convWeights]).toEqual(["0.973", "450", "9,633,792", "1,728"]);
    expect((224 * 224 * 3 * 64).toLocaleString("en-US")).toBe(DLF.denseWeights);
    expect((3 * 3 * 3 * 64).toLocaleString("en-US")).toBe(DLF.convWeights);
    expect(A.convMap).toHaveLength(6);
    expect(A.pooled.flat()).toHaveLength(9);
    expect(10 - 3 + 1).toBe(8); // quiz 1
  });
  it("transformers", () => {
    expect(DLF.itLatte).toBe("0.51");
    expect(A.itWeights[3].toFixed(2)).toBe(DLF.itLatte);
    expect(A.itWeights.indexOf(Math.max(...A.itWeights))).toBe(3); // "it" looks at latte most
    expect(A.itWeights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const causal = Wd.attentionRow("it", true, true);
    expect(causal.map((v) => v.toFixed(2))).toEqual(["0.14", "0.08", "0.06", "0.57", "0.06", "0.10", "0.00", "0.00"]);
    expect(DLT.transformers.patterns[2].s.output).toContain("'latte': 0.57");
  });
});

describe("TypeScript network helpers", () => {
  it("training lowers the loss and is deterministic", () => {
    const X = [[0, 0], [1, 1], [0, 1], [1, 0]], y = [0, 1, 0, 1];
    const a = train(initNet([2, 3, 1], "tanh", 1), X, y, { epochs: 200, lr: 0.5 });
    const b = train(initNet([2, 3, 1], "tanh", 1), X, y, { epochs: 200, lr: 0.5 });
    expect(a.history.train[200]).toBeLessThan(a.history.train[0]);
    expect(a.history.train).toEqual(b.history.train);
    expect(predict(a.net, [1, 1])).toBeGreaterThan(0.5);
  });
  it("blur keeps a uniform image unchanged", () => {
    const img = Array.from({ length: 5 }, () => Array(5).fill(1));
    conv2d(img, KERNELS.blur.k).flat().forEach((v) => expect(v).toBeCloseTo(1, 10));
  });
  it("the neuron's 50% line lies where the weighted sum is 0", () => {
    const line = Wd.neuronLine(3.9, 1.47, -0.43, { x0: -4, x1: 36, y0: 0, y1: 12 })!;
    expect(line).not.toBeNull();
    for (const [t, s] of line) {
      const z = (3.9 * (t - Wd.ICED_STATS[0].mu)) / Wd.ICED_STATS[0].sd + (1.47 * (s - Wd.ICED_STATS[1].mu)) / Wd.ICED_STATS[1].sd - 0.43;
      expect(z).toBeCloseTo(0, 8);
    }
  });
});
