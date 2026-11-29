/** Step data for the Math for ML animations. Every number is computed from src/lib/mathlab.ts (checked by tests). */
import type { AnimStep } from "../../components/animations/StepAnimation";
import { bayes, cosine, CUSTOMERS, descend, dot, FRAUD, grad, LEARNING_RATES, loss, LOYALTY_WEIGHTS, norm, revenue, revenueSlope, secantSlope, W_BEST } from "../../lib/mathlab";

const r = (v: number, d = 2) => String(Math.round(v * 10 ** d) / 10 ** d).replace("-", "−");

// Vectors: the dot product and cosine similarity of you [5, 2] and a latte [3, 4].
const you = [5, 2], latte = [3, 4];
export const vectorNumbers = { dot: dot(you, latte), youLen: norm(you), latteLen: norm(latte), cos: cosine(you, latte) };
const vRows = (withProduct: boolean) => ["strength", "sweetness"].map((f, i) => ({ id: f, cells: withProduct ? [f, you[i], latte[i], you[i] * latte[i]] : [f, you[i], latte[i]], state: withProduct ? ("new" as const) : undefined }));
export const vectorsSteps: AnimStep[] = [
  { caption: "A vector is a list of numbers that describes something. Your taste: strength 5, sweetness 2. A latte: strength 3, sweetness 4.", tables: [{ title: "two vectors", columns: ["feature", "you", "latte"], rows: vRows(false) }] },
  { caption: "The dot product: multiply the matching parts…", tables: [{ title: "multiply matching parts", columns: ["feature", "you", "latte", "×"], hotCols: [3], rows: vRows(true) }] },
  { caption: `…and add them up: 15 + 8 = ${vectorNumbers.dot}. A big dot product means the vectors point in similar directions (and are long).`, tables: [{ title: "dot product", columns: ["feature", "you", "latte", "×"], hotCols: [3], rows: [...vRows(true).map((x) => ({ ...x, state: undefined })), { id: "sum", cells: ["sum", "", "", vectorNumbers.dot], state: "hit" as const }] }] },
  { caption: `Divide by both lengths (${r(vectorNumbers.youLen)} and ${r(vectorNumbers.latteLen)}) to ignore size and keep only direction: cosine similarity = ${r(vectorNumbers.cos, 3)}. 1 means the same direction.`, tables: [{ title: "cosine similarity", columns: ["step", "value"], rows: [{ id: "d", cells: ["dot product", vectorNumbers.dot] }, { id: "l", cells: ["length of you × length of latte", `${r(vectorNumbers.youLen)} × ${r(vectorNumbers.latteLen)}`] }, { id: "c", cells: ["cosine similarity", r(vectorNumbers.cos, 3)], state: "hit" }] }] },
];

// Matrices: each customer row · weights.
const scores = CUSTOMERS.map((c) => dot(c.v, LOYALTY_WEIGHTS));
const short = (n: string) => n.split(" ")[0];
const mRows = (upto: number) => CUSTOMERS.map((c, i) => ({ id: c.name, cells: [short(c.name), ...c.v, i <= upto ? r(scores[i]) : ""], state: i === upto ? ("hit" as const) : undefined }));
export const matricesSteps: AnimStep[] = [
  { caption: "A matrix is a table of numbers: 4 customers (rows) × 3 features (columns). Its shape is (4, 3).", tables: [{ title: "X: customers", columns: ["", "visits", "spend", "days"], rows: CUSTOMERS.map((c) => ({ id: c.name, cells: [short(c.name), ...c.v] })) }, { title: "w: weights", columns: ["feature", "weight"], rows: ["visits", "spend", "days"].map((f, i) => ({ id: f, cells: [f, LOYALTY_WEIGHTS[i]] })) }] },
  { caption: `X @ w takes each row's dot product with the weights. Ana: 12×2 + 6.5×0.5 + 2×(−0.3) = ${r(scores[0])}.`, tables: [{ title: "X @ w", columns: ["", "visits", "spend", "days", "score"], hotCols: [4], rows: mRows(0) }] },
  { caption: "Then Ben, Chen and Dara: the same recipe for every row.", tables: [{ title: "X @ w", columns: ["", "visits", "spend", "days", "score"], hotCols: [4], rows: mRows(2) }] },
  { caption: "One operation, four scores. With a million customers it's still one line, and the computer does it very fast. That's why ML is built on matrices.", tables: [{ title: "X @ w", columns: ["", "visits", "spend", "days", "score"], hotCols: [4], rows: mRows(3).map((x) => ({ ...x, state: undefined })) }] },
];

// Slopes & derivatives: secant slopes at $3 approach the derivative.
export const secants = [1, 0.1, 0.01, 0.001].map((h) => ({ h, slope: secantSlope(revenue, 3, h) }));
export const derivativesSteps: AnimStep[] = [
  { caption: `At $3 a cup, Maya sells 140 cups: revenue $${revenue(3)}. At $4: $${revenue(4)}. The slope between them is rise ÷ run = ${revenue(4) - revenue(3)} ÷ 1.`, tables: [{ title: "two prices", columns: ["price", "cups", "revenue"], rows: [3, 4].map((p) => ({ id: p, cells: [`$${p}`, 200 - 20 * p, `$${revenue(p)}`] })) }] },
  { caption: "Move the second point closer (smaller step h) and the slope changes…", tables: [{ title: "slope between $3 and $3 + h", columns: ["h", "slope"], rows: secants.slice(0, 2).map((s, i) => ({ id: s.h, cells: [s.h, r(s.slope)], state: i === 1 ? ("new" as const) : undefined })) }] },
  { caption: `…and settles on one number: the derivative, the slope exactly at $3. Here it's ${revenueSlope(3)}: raising the price a little adds about $${revenueSlope(3)} of revenue per dollar.`, tables: [{ title: "slope between $3 and $3 + h", columns: ["h", "slope"], rows: [...secants.map((s) => ({ id: s.h, cells: [s.h, r(s.slope)] })), { id: "d", cells: ["→ 0", revenueSlope(3)], state: "hit" as const }] }] },
  { caption: "Where the derivative is 0, the curve is flat: the top (or bottom). At $5 the slope is 0, and revenue is at its maximum.", tables: [{ title: "derivative = 200 − 40 × price", columns: ["price", "slope", "meaning"], rows: [[3, "raise"], [5, "best"], [7, "lower"]].map(([p, m]) => ({ id: p, cells: [`$${p}`, r(revenueSlope(p as number)), m], state: p === 5 ? ("hit" as const) : undefined })) }] },
];

// Gradients: three steps of gradient descent with learning rate 0.003.
const lr = LEARNING_RATES.good;
export const gdPath = descend(lr, 3);
const gdRows = (n: number) => gdPath.slice(0, n).map((w, i) => ({ id: i, cells: [i, r(w, 3), r(grad(w), 1), r(w - lr * grad(w), 3)], state: i === n - 1 ? ("new" as const) : undefined }));
export const gradientsSteps: AnimStep[] = [
  { caption: "Training a model means finding the w that makes the loss (the average squared error) smallest. Start with a guess: w = 0.", tables: [{ title: "start", columns: ["step", "w", "loss"], rows: [{ id: 0, cells: [0, 0, r(loss(0), 1)], state: "new" }] }] },
  { caption: `The gradient is the slope of the loss at w. It's ${r(grad(0), 1)}: steeply downhill toward bigger w. Step against it: w − ${lr} × gradient.`, tables: [{ title: "gradient descent (learning rate 0.003)", columns: ["step", "w", "gradient", "new w"], hotCols: [2], rows: gdRows(1) }] },
  { caption: "Repeat. The first step overshoots a little; the next ones correct it.", tables: [{ title: "gradient descent (learning rate 0.003)", columns: ["step", "w", "gradient", "new w"], hotCols: [2], rows: gdRows(3) }] },
  { caption: `After a few more steps, w settles at ${r(W_BEST, 3)}, where the gradient is 0: the bottom of the loss curve. Neural networks do exactly this, with millions of weights at once.`, tables: [{ title: "result", columns: ["what", "value"], rows: [{ id: "w", cells: ["best w", r(W_BEST, 3)], state: "hit" }, { id: "g", cells: ["gradient there", "0"] }] }] },
];

// Probability: natural frequencies.
const b = bayes(FRAUD);
export const fraudNumbers = b;
export const probabilitySteps: AnimStep[] = [
  { caption: "Picture 10,000 orders. 1% are fraud: 100 orders. The other 9,900 are good.", tables: [{ title: "10,000 orders", columns: ["group", "orders"], rows: [{ id: "f", cells: ["fraud", b.fraud], state: "new" }, { id: "g", cells: ["good", b.legit.toLocaleString("en-US")], state: "new" }] }] },
  { caption: `The model flags 95% of fraud (${b.caught} orders) and, by mistake, 5% of good orders (${b.falseAlarms} orders).`, tables: [{ title: "who gets flagged", columns: ["group", "flagged", "not flagged"], rows: [{ id: "f", cells: ["fraud", b.caught, b.missed], state: "new" }, { id: "g", cells: ["good", b.falseAlarms, b.cleared.toLocaleString("en-US")], state: "new" }] }] },
  { caption: `Now look only at flagged orders: ${b.caught + b.falseAlarms} in total, and only ${b.caught} are fraud. P(fraud | flagged) = ${b.caught} ÷ ${b.caught + b.falseAlarms} = ${(b.posterior * 100).toFixed(1)}%.`, tables: [{ title: "flagged orders only", columns: ["group", "flagged"], rows: [{ id: "f", cells: ["fraud", b.caught], state: "hit" }, { id: "g", cells: ["good", b.falseAlarms], state: "dim" }, { id: "t", cells: ["total", b.caught + b.falseAlarms] }] }] },
  { caption: "That's Bayes' rule: when the thing you're looking for is rare, even a good detector raises mostly false alarms. The base rate matters.", tables: [{ title: "two different questions", columns: ["question", "answer"], rows: [{ id: "a", cells: ["P(flagged | fraud)", "95%"] }, { id: "b", cells: ["P(fraud | flagged)", `${(b.posterior * 100).toFixed(1)}%`], state: "hit" }] }] },
];
