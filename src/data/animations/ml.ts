/**
 * Step data for the Machine learning animations. Numbers come from src/lib/mllab.ts (exact algorithms on
 * src/lib/mldata.ts) or from the real Python outputs via MLF; tests/unit/ml-track-facts.test.ts checks them.
 */
import type { AnimRow, AnimStep } from "../../components/animations/StepAnimation";
import { MEMBERS, MEMBER_FEATURES, STORE_DAYS } from "../../lib/mldata";
import { assign, bestSplit, forest, growTree, linreg, moveCenters, predictLin, predictTree, scaler, shuffled, sigmoid, type Pt, type Tree } from "../../lib/mllab";
import { MLF } from "../ml";

const r = (v: number, d = 2) => String(Math.round(v * 10 ** d) / 10 ** d).replace("-", "−");
const pct = (v: number) => `${Math.round(v * 100)}%`;
const X = MEMBERS.map((m) => MEMBER_FEATURES.map((f) => m[f]));
const Y = MEMBERS.map((m) => m.churned);
const ALL = X.map((_, i) => i);

// ---------- What is ML: a rule written by hand vs a rule learned from examples ----------
const few = MEMBERS.slice(0, 6);
export const learnedSplit = bestSplit(X, Y, ALL, [0, 1, 2, 3, 4])!;
const side = (left: boolean) => {
  const idx = ALL.filter((i) => (X[i][learnedSplit.f] <= learnedSplit.t) === left);
  return { n: idx.length, churned: idx.reduce((s, i) => s + Y[i], 0) };
};
export const splitSides = { left: side(true), right: side(false) };
export const whatisSteps: AnimStep[] = [
  { caption: "Traditional programming: a person writes the rule. \"Away more than 20 days → will churn.\" It works sometimes, but someone had to guess 20.", tables: [{ title: "a hand-written rule", columns: ["member", "days away", "rule says", "really churned"], rows: few.map((m) => ({ id: m.member_id, cells: [m.member_id, m.days_since_visit, m.days_since_visit > 20 ? "churn" : "stay", m.churned ? "yes" : "no"], state: (m.days_since_visit > 20) !== (m.churned === 1) ? ("out" as const) : undefined })) }] },
  { caption: "Machine learning: instead of the rule, give the computer examples with the answers: 360 members, and whether each one churned.", tables: [{ title: "examples (features + answer)", columns: ["visits", "spend", "days away", "app", "churned"], hotCols: [4], rows: few.map((m) => ({ id: m.member_id, cells: [m.visits, `$${m.avg_spend}`, m.days_since_visit, m.app_user, m.churned] })) }] },
  { caption: `The algorithm tries every possible question and keeps the one that best separates churners from stayers: "days away ≤ ${learnedSplit.t}?". Nobody told it ${learnedSplit.t}; it learned it from the data.`, tables: [{ title: "the learned question", columns: ["group", "members", "churned", "churn rate"], rows: [{ id: "l", cells: [`≤ ${learnedSplit.t} days`, splitSides.left.n, splitSides.left.churned, pct(splitSides.left.churned / splitSides.left.n)] }, { id: "r", cells: [`> ${learnedSplit.t} days`, splitSides.right.n, splitSides.right.churned, pct(splitSides.right.churned / splitSides.right.n)], state: "hit" }] }] },
  { caption: "That learned rule is the model. Give it a new member it has never seen and it predicts. Retrain on new data and the rule updates itself.", tables: [{ title: "predict a new member", columns: ["days away", "→", "prediction"], rows: [{ id: "a", cells: [25, `> ${learnedSplit.t}`, "likely to churn"], state: "hit" }, { id: "b", cells: [6, `≤ ${learnedSplit.t}`, "likely to stay"] }] }] },
];

// ---------- Linear regression: a weighted sum, fitted by least squares ----------
const dayX = (d: (typeof STORE_DAYS)[number]) => [d.temp_c, d.weekday >= 5 ? 1 : 0, d.promo, d.rain_mm];
export const linW = linreg(STORE_DAYS.map(dayX), STORE_DAYS.map((d) => d.cups));
const showDays = [STORE_DAYS[0], STORE_DAYS[1], STORE_DAYS[5], STORE_DAYS[12]];
export const linregSteps: AnimStep[] = [
  { caption: "Each day is a row of features (temperature, weekend, promotion, rain) plus the answer we want to predict: cups sold.", tables: [{ title: "store days", columns: ["temp", "weekend", "promo", "rain", "cups"], hotCols: [4], rows: showDays.map((d) => ({ id: d.day, cells: [...dayX(d), d.cups] })) }] },
  { caption: "Linear regression predicts with a weighted sum: a starting value plus a weight for each feature. Fitting finds the weights with the smallest squared errors.", tables: [{ title: "learned weights", columns: ["part", "weight"], rows: [["start (intercept)", Math.round(linW[0] * 10) / 10], ["× temp", linW[1]], ["× weekend", linW[2]], ["× promo", linW[3]], ["× rain", linW[4]]].map(([n, w]) => ({ id: n, cells: [n, r(w as number)], state: "new" as const })) }] },
  { caption: `Predict day 6 (a rainy Saturday): ${r(linW[0], 1)} + ${r(linW[1])}×5.8 + ${r(linW[2], 1)}×1 + ${r(linW[3], 1)}×0 − ${r(-linW[4], 1)}×9.4 ≈ ${Math.round(predictLin(linW, dayX(STORE_DAYS[5])))} cups.`, tables: [{ title: "predictions", columns: ["day", "actual", "predicted", "error"], hotCols: [2], rows: showDays.map((d) => { const p = predictLin(linW, dayX(d)); return { id: d.day, cells: [d.day, d.cups, Math.round(p), r(d.cups - p, 0)], state: d.day === 6 ? ("hit" as const) : undefined }; }) }] },
  { caption: `No line is perfect: each day has an error. Over all 240 days the model explains ${pct(Number(MLF.linR2))} of the ups and downs (R² = ${MLF.linR2}) and misses by about ${MLF.linMae} cups on average.`, tables: [{ title: "how good is it?", columns: ["measure", "value"], rows: [{ id: "r2", cells: ["R²", MLF.linR2], state: "hit" }, { id: "mae", cells: ["average miss (MAE)", `${MLF.linMae} cups`] }] }] },
];

// ---------- Logistic regression: score → sigmoid → probability → decision ----------
const scores = [-2, -0.5, 0.8, 2.5];
export const logregSteps: AnimStep[] = [
  { caption: "Like linear regression, logistic regression first computes a score: a weighted sum of the features. Long absences push the score up; frequent visits and the app push it down.", tables: [{ title: "four members' scores", columns: ["member", "score"], rows: scores.map((z, i) => ({ id: i, cells: ["ABCD"[i], r(z, 1)] })) }] },
  { caption: "A score can be any number, but we want a probability between 0 and 1. The sigmoid curve squeezes it: big negative → near 0, zero → 0.5, big positive → near 1.", tables: [{ title: "sigmoid(score)", columns: ["member", "score", "P(churn)"], hotCols: [2], rows: scores.map((z, i) => ({ id: i, cells: ["ABCD"[i], r(z, 1), r(sigmoid(z))], state: "new" as const })) }] },
  { caption: "To get a yes/no answer, compare with a threshold. The default is 0.5.", tables: [{ title: "threshold 0.5", columns: ["member", "P(churn)", "prediction"], rows: scores.map((z, i) => ({ id: i, cells: ["ABCD"[i], r(sigmoid(z)), sigmoid(z) >= 0.5 ? "churns" : "stays"], state: sigmoid(z) >= 0.5 ? ("hit" as const) : undefined })) }] },
  { caption: `On ${MLF.testN} test members the model is right ${pct(Number(MLF.logAcc))} of the time (${MLF.logAcc}). Always compare with the baseline "nobody churns": ${MLF.baseline}.`, tables: [{ title: "test accuracy", columns: ["model", "accuracy"], rows: [{ id: "b", cells: ["baseline: predict \"stays\" for all", MLF.baseline], state: "dim" }, { id: "l", cells: ["logistic regression", MLF.logAcc], state: "hit" }] }] },
];

// ---------- Decision trees: split, split again, read off the leaf ----------
export const tree2 = growTree(X, Y, ALL, 2) as Extract<Tree, { leaf: false }>;
const node = (label: string, t: Tree, state?: AnimRow["state"]): AnimRow => ({ id: label, cells: [label, t.n, Math.round(t.p * t.n), pct(t.p)], state });
const L = tree2.left as Extract<Tree, { leaf: false }>, R = tree2.right as Extract<Tree, { leaf: false }>;
const cols = ["group", "members", "churned", "churn rate"];
export const treesSteps: AnimStep[] = [
  { caption: `Start with all 360 members: ${Math.round(tree2.p * 360)} churned (${pct(tree2.p)}). The tree looks for the yes/no question that best separates churners from stayers.`, tables: [{ title: "all members", columns: cols, rows: [node("everyone", tree2)] }] },
  { caption: `Best first question: "days since last visit ≤ ${tree2.t}?" Two groups with very different churn rates: ${pct(L.p)} and ${pct(R.p)}.`, tables: [{ title: "first split", columns: cols, rows: [node(`≤ ${tree2.t} days`, L, "new"), node(`> ${tree2.t} days`, R, "new")] }] },
  { caption: `Then each group gets its own best question. Both pick days away again (≤ ${L.t} and ≤ ${R.t}): it's the strongest signal in this data.`, tables: [{ title: "second split (leaves)", columns: cols, rows: [node(`≤ ${L.t} days`, L.left), node(`${L.t}–${tree2.t} days`, L.right), node(`${tree2.t}–${R.t} days`, R.left, "hit"), node(`> ${R.t} days`, R.right, "hit")] }] },
  { caption: `To predict, a new member walks down the questions to a leaf. Away 25 days: > ${tree2.t}, then ≤ ${R.t} → leaf with ${pct(R.left.p)} churn → predict "churns". The leaf's rate is also its probability.`, tables: [{ title: "a new member: away 25 days", columns: ["question", "answer"], rows: [{ id: 1, cells: [`days ≤ ${tree2.t}?`, "no"] }, { id: 2, cells: [`days ≤ ${R.t}?`, "yes"] }, { id: 3, cells: ["prediction", `churns (${pct(predictTree(tree2, [3, 9, 25, 0, 4]))})`], state: "hit" }] }] },
];

// ---------- Random forests: many different trees vote ----------
export const forestVotes = forest(X, Y, ALL, 5, 3, 1).map((t) => predictTree(t, [3, 9, 25, 0, 4]));
const avgVote = forestVotes.reduce((a, b) => a + b, 0) / forestVotes.length;
export const forestAverage = avgVote;
const voteRows = (n: number): AnimRow[] => forestVotes.slice(0, n).map((p, i) => ({ id: i, cells: [`tree ${i + 1}`, r(p), p >= 0.5 ? "churns" : "stays"], state: i === n - 1 ? "new" : undefined }));
export const ensemblesSteps: AnimStep[] = [
  { caption: "One deep tree memorizes its training data, quirks and all. Change a few rows and you get a different tree. A forest uses that: build many different trees and let them vote.", tables: [{ title: "how each tree is made different", columns: ["trick", "what it does"], rows: [{ id: "b", cells: ["bootstrap", "each tree trains on a random resample of members"] }, { id: "f", cells: ["random features", "each split may only use a few random features"] }] }] },
  { caption: "Ask a new member (away 25 days, 3 visits, no app) to every tree. Each gives its own churn probability.", tables: [{ title: "votes", columns: ["tree", "P(churn)", "says"], rows: voteRows(3) }] },
  { caption: `Trees disagree: one says ${r(Math.min(...forestVotes))}, another ${r(Math.max(...forestVotes))}. Individual trees are noisy.`, tables: [{ title: "votes", columns: ["tree", "P(churn)", "says"], rows: voteRows(5) }] },
  { caption: `The forest averages them: ${r(avgVote)} → "churns". Averaging cancels out individual mistakes. On the test members: one deep tree ${MLF.oneTree}, a forest of 100 trees ${MLF.forest}.`, tables: [{ title: "the forest's answer", columns: ["", "value"], rows: [{ id: "a", cells: ["average of 5 trees", r(avgVote)], state: "hit" }, { id: "t", cells: ["test accuracy: one tree", MLF.oneTree], state: "dim" }, { id: "f", cells: ["test accuracy: forest", MLF.forest] }] }] },
];

// ---------- k-means: assign to the nearest center, move centers, repeat ----------
export const kmPoints: Pt[] = MEMBERS.slice(0, 9).map((m) => [m.visits, m.avg_spend]);
const c0: Pt[] = [kmPoints[0], kmPoints[1], kmPoints[2]];
const l1 = assign(kmPoints, c0), c1 = moveCenters(kmPoints, l1, c0), l2 = assign(kmPoints, c1), c2 = moveCenters(kmPoints, l2, c1);
export const kmSteps = { c0, l1, c1, l2, c2, done: assign(kmPoints, c2).every((l, i) => l === l2[i]) };
const pt = (p: Pt) => `(${r(p[0], 1)}, $${r(p[1], 1)})`;
const kmRows = (labels: number[] | null, changedFrom?: number[]): AnimRow[] => kmPoints.map((p, i) => ({ id: i, cells: [MEMBERS[i].member_id, p[0], `$${p[1]}`, labels ? `group ${"ABC"[labels[i]]}` : "?"], state: changedFrom && changedFrom[i] !== labels![i] ? "new" : undefined }));
const ctrRows = (cs: Pt[]): AnimRow[] => cs.map((c, k) => ({ id: k, cells: [`center ${"ABC"[k]}`, pt(c)] }));
export const clusteringSteps: AnimStep[] = [
  { caption: "Nine members, no labels. k-means with k = 3 starts by picking 3 starting centers (here: the first three members).", tables: [{ title: "members", columns: ["member", "visits", "spend", "group"], rows: kmRows(null) }, { title: "centers", columns: ["", "(visits, spend)"], rows: ctrRows(c0) }] },
  { caption: "Step 1, assign: every member joins its nearest center.", tables: [{ title: "members", columns: ["member", "visits", "spend", "group"], hotCols: [3], rows: kmRows(l1) }, { title: "centers", columns: ["", "(visits, spend)"], rows: ctrRows(c0) }] },
  { caption: "Step 2, update: move each center to the average of its members.", tables: [{ title: "members", columns: ["member", "visits", "spend", "group"], rows: kmRows(l1) }, { title: "centers moved", columns: ["", "(visits, spend)"], rows: ctrRows(c1).map((x) => ({ ...x, state: "new" as const })) }] },
  { caption: `Repeat until nobody changes group. Here it settles right away: frequent small spenders, occasional visitors, and big office orders. On all 360 members, the groups have ${MLF.segSizes} members.`, tables: [{ title: "final groups", columns: ["member", "visits", "spend", "group"], hotCols: [3], rows: kmRows(l2, l1) }, { title: "final centers", columns: ["", "(visits, spend)"], rows: ctrRows(c2).map((x) => ({ ...x, state: "hit" as const })) }] },
];

// ---------- Overfitting: train vs test accuracy as depth grows ----------
const dRows = (upto: number, hit?: string): AnimRow[] => MLF.depthRows.slice(0, upto).map((d) => ({ id: d.depth, cells: [d.depth === "None" ? "unlimited" : d.depth, d.train, d.test, `+${d.gap}`], state: d.depth === hit ? "hit" : undefined }));
const dCols = ["depth", "train", "test", "gap"];
export const overfittingSteps: AnimStep[] = [
  { caption: "Train decision trees of growing depth on 270 members, then score each on those members (train) and on 90 it never saw (test).", tables: [{ title: "accuracy", columns: dCols, rows: dRows(2) }] },
  { caption: "A bit more depth helps both scores: the model learns real patterns.", tables: [{ title: "accuracy", columns: dCols, hotCols: [2], rows: dRows(5, "6") }] },
  { caption: "Past that, train accuracy keeps climbing toward 1.0, but test accuracy falls. The tree is memorizing noise: overfitting.", tables: [{ title: "accuracy", columns: dCols, hotCols: [3], rows: dRows(7, "None") }] },
  { caption: "The fix: choose the complexity that does best on data the model hasn't seen, and prefer the simpler model when scores are close. Too simple underfits; too complex overfits.", tables: [{ title: "the trade-off", columns: ["model", "on training data", "on new data"], rows: [{ id: "u", cells: ["too simple (underfit)", "poor", "poor"], state: "dim" }, { id: "g", cells: ["just right", "good", "good"], state: "hit" }, { id: "o", cells: ["too complex (overfit)", "excellent", "worse"], state: "dim" }] }] },
];

// ---------- Train/test split ----------
/** Ten members to illustrate a split: the first seven who stayed and the first three who churned. */
export const splitMembers = [...MEMBERS.filter((m) => !m.churned).slice(0, 7), ...MEMBERS.filter((m) => m.churned).slice(0, 3)].sort((a, b) => a.member_id - b.member_id);
export const splitOrder = shuffled(10, 4);
const splitRows = (shuffle: boolean, mark: boolean): AnimRow[] => (shuffle ? splitOrder : splitOrder.map((_, i) => i)).map((i, k) => ({ id: i, cells: [splitMembers[i].member_id, splitMembers[i].churned ? "churned" : "stayed", mark ? (k < 8 ? "train" : "test") : ""], state: mark && k >= 8 ? "hit" : undefined }));
export const splitSteps: AnimStep[] = [
  { caption: "Ten members, in the order they joined. If we test on the same rows we trained on, the model can just remember the answers.", tables: [{ title: "members", columns: ["member", "outcome", "part"], rows: splitRows(false, false) }] },
  { caption: "Shuffle first (random_state fixes the shuffle, so you get the same split every time)…", tables: [{ title: "shuffled", columns: ["member", "outcome", "part"], rows: splitRows(true, false) }] },
  { caption: "…then keep the last part aside as the test set. The model never sees it during training.", tables: [{ title: "split 80 / 20", columns: ["member", "outcome", "part"], hotCols: [2], rows: splitRows(true, true) }] },
  { caption: `With the real data: an unlimited tree trained on ${MLF.trainN} members scores ${MLF.splitTrain} on them, but ${MLF.splitTest} on the ${MLF.testN} test members. Only the test score is honest.`, tables: [{ title: "train vs test", columns: ["scored on", "accuracy"], rows: [{ id: "tr", cells: ["training members", MLF.splitTrain], state: "dim" }, { id: "te", cells: ["test members", MLF.splitTest], state: "hit" }] }] },
];

// ---------- Cross-validation: 5 folds, every member tested once ----------
const foldRows = (upto: number): AnimRow[] => [0, 1, 2, 3, 4].map((f) => ({ id: f, cells: [`round ${f + 1}`, ...[0, 1, 2, 3, 4].map((p) => (p === f ? "test" : "train")), f < upto ? MLF.folds[f] : ""], state: f === upto - 1 ? "new" : undefined }));
const foldCols = ["", "part 1", "part 2", "part 3", "part 4", "part 5", "accuracy"];
export const cvSteps: AnimStep[] = [
  { caption: "Split the members into 5 equal parts (folds). Round 1: train on parts 2–5, test on part 1.", tables: [{ title: "5-fold cross-validation", columns: foldCols, rows: foldRows(1).slice(0, 1) }] },
  { caption: "Round 2: test on part 2, train on the rest. Each round trains a fresh model.", tables: [{ title: "5-fold cross-validation", columns: foldCols, rows: foldRows(2).slice(0, 2) }] },
  { caption: `After 5 rounds every member has been tested exactly once. The scores vary from ${MLF.folds.reduce((a, b) => (Number(b) < Number(a) ? b : a))} to ${MLF.folds.reduce((a, b) => (Number(b) > Number(a) ? b : a))}: one split alone could have fooled you.`, tables: [{ title: "5-fold cross-validation", columns: foldCols, rows: foldRows(5) }] },
  { caption: `Report the mean and the spread: ${MLF.cvMean} ± ${MLF.cvStd}. Use it to compare models and choose settings; keep a final test set for the very end.`, tables: [{ title: "result", columns: ["", "accuracy"], rows: [{ id: "m", cells: ["mean", MLF.cvMean], state: "hit" }, { id: "s", cells: ["spread (std)", MLF.cvStd] }] }] },
];

// ---------- Evaluation metrics: the confusion matrix ----------
const [tn, fp, fn, tp] = MLF.cm;
const cmTable = (hot?: "p" | "r") => ({ title: "confusion matrix (90 test members)", columns: ["", "predicted stays", "predicted churns"], hotCols: hot === "p" ? [2] : undefined, rows: [{ id: "s", cells: ["really stayed", `${tn} ✓`, `${fp} false alarm`] }, { id: "c", cells: ["really churned", `${fn} missed`, `${tp} ✓`], state: hot === "r" ? ("hit" as const) : undefined }] });
export const metricsSteps: AnimStep[] = [
  { caption: "Compare predictions with the truth on the test members. Four outcomes: two kinds of right, two kinds of wrong.", tables: [cmTable()] },
  { caption: `Accuracy = right ÷ all = (${tn} + ${tp}) ÷ 90 = ${r((tn + tp) / 90, 3)}. But "nobody churns" already gets ${MLF.baseline}, so accuracy alone hides a lot.`, tables: [cmTable()] },
  { caption: `Precision: of the ${tp + fp} members we flagged, ${tp} really churned → ${MLF.precision}. High precision = few false alarms.`, tables: [cmTable("p")] },
  { caption: `Recall: of the ${tp + fn} real churners, we caught ${tp} → ${MLF.recall}. We missed ${fn}! Lowering the threshold to 0.3 raises recall to ${MLF.recall03}, at the cost of more false alarms.`, tables: [cmTable("r")] },
];

// ---------- Feature engineering ----------
const fd = [STORE_DAYS[2], STORE_DAYS[5], STORE_DAYS[100], STORE_DAYS[150]];
const wd = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const featuresSteps: AnimStep[] = [
  { caption: "The raw columns: weekday as 0–6 and temperature in °C. A straight-line model reads weekday 6 as \"6 times Monday\", and can't bend for cold and hot days.", tables: [{ title: "raw", columns: ["day", "weekday", "temp", "cups"], rows: fd.map((d) => ({ id: d.day, cells: [wd[d.weekday], d.weekday, d.temp_c, d.cups] })) }] },
  { caption: "New feature: weekend = 1 on Saturday and Sunday. That's what actually drives sales.", tables: [{ title: "engineered", columns: ["day", "weekend", "temp", "cups"], hotCols: [1], rows: fd.map((d) => ({ id: d.day, cells: [wd[d.weekday], d.weekday >= 5 ? 1 : 0, d.temp_c, d.cups] })) }] },
  { caption: "New feature: (temp − 12)². Large on both cold and hot days, small on mild days. It turns the U-shape into a straight line the model can fit.", tables: [{ title: "engineered", columns: ["day", "weekend", "temp", "(temp − 12)²", "cups"], hotCols: [3], rows: fd.map((d) => ({ id: d.day, cells: [wd[d.weekday], d.weekday >= 5 ? 1 : 0, d.temp_c, r((d.temp_c - 12) ** 2, 1), d.cups] })) }] },
  { caption: `Same algorithm, better features: test R² rises from ${MLF.rawR2} to ${MLF.engR2}. Good features often matter more than a fancier model.`, tables: [{ title: "linear regression, test R²", columns: ["features", "R²"], rows: [{ id: "r", cells: ["raw", MLF.rawR2], state: "dim" }, { id: "e", cells: ["engineered", MLF.engR2], state: "hit" }] }] },
];

// ---------- Pipelines: raw row → prepared numbers → model ----------
const newMember = { city: "Tokyo", visits: 2, avg_spend: 9.5, days_since_visit: 28, app_user: 0, tenure_months: 4 };
const num = ["visits", "avg_spend", "days_since_visit", "tenure_months"] as const;
const scale = scaler(MEMBERS.map((m) => num.map((f) => m[f])));
export const scaledNew = scale(num.map((f) => newMember[f]));
export const pipelinesSteps: AnimStep[] = [
  { caption: "A new member arrives as raw data: a city name and numbers on very different scales.", tables: [{ title: "raw input", columns: ["column", "value"], rows: Object.entries(newMember).map(([k, v]) => ({ id: k, cells: [k, v] })) }] },
  { caption: "Step 1 (StandardScaler): each number becomes \"how many standard deviations from the average member\", using averages learned from the training data.", tables: [{ title: "scaled", columns: ["column", "raw", "scaled"], hotCols: [2], rows: num.map((f, i) => ({ id: f, cells: [f, newMember[f], r(scaledNew[i])], state: "new" as const })) }] },
  { caption: "Step 2 (OneHotEncoder): the city becomes three 0/1 columns. app_user is already 0/1 and passes through.", tables: [{ title: "encoded", columns: ["column", "value"], hotCols: [1], rows: ["London", "New York", "Tokyo"].map((c) => ({ id: c, cells: [`city_${c}`, c === newMember.city ? 1 : 0], state: "new" as const })) }] },
  { caption: `Step 3 (the model): the prepared row goes into logistic regression → P(churn) = ${MLF.pipeP}. One pipeline object does all three steps, the same way in training and in production.`, tables: [{ title: "pipeline", columns: ["step", "does"], rows: [{ id: 1, cells: ["prep: scale + one-hot", "learned on training data only"] }, { id: 2, cells: ["model: logistic regression", `P(churn) = ${MLF.pipeP}`], state: "hit" }] }] },
];
