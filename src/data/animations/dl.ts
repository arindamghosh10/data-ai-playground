/**
 * Step data for the Deep learning animations. Numbers come from src/lib/dllab.ts (exact math on
 * src/lib/dldata.ts) or from the real Python outputs via DLF; tests/unit/dl-track-facts.test.ts checks them.
 */
import type { AnimStep } from "../../components/animations/StepAnimation";
import { ICED, ITEMS, SEVEN } from "../../lib/dldata";
import { ACTS, attention, backpropExample, conv2d, cooccurrence, embeddings2d, ICED_X, KERNELS, maxPool, nearestItems, QK, SENTENCE, sigmoid, standardizer } from "../../lib/dllab";
import { DLF } from "../dl";

const r = (v: number, d = 2) => String(Math.round(v * 10 ** d) / 10 ** d).replace("-", "−");
const pct = (v: number) => `${Math.round(v * 100)}%`;

// ---------- The neuron: inputs × weights + bias → sigmoid ----------
const std = standardizer(ICED_X);
export const neuronW = DLF.neuronW.map(Number), neuronB = Number(DLF.neuronB);
const showIced = [...ICED.filter((d) => d.iced).slice(0, 2), ...ICED.filter((d) => !d.iced).slice(0, 2)].sort((a, b) => a.customer - b.customer);
export const neuronRows = showIced.map((d) => {
  const [t, s] = std([d.temp_c, d.sun_hours]);
  const z = neuronW[0] * t + neuronW[1] * s + neuronB;
  return { d, t, s, z, p: sigmoid(z) };
});
export const neuronSteps: AnimStep[] = [
  { caption: "A neuron takes a few numbers in. Here: the temperature and hours of sun when a customer ordered, and whether they chose an iced drink.", tables: [{ title: "inputs", columns: ["customer", "temp °C", "sun hours", "iced?"], hotCols: [3], rows: neuronRows.map(({ d }) => ({ id: d.customer, cells: [d.customer, d.temp_c, d.sun_hours, d.iced ? "yes" : "no"] })) }] },
  { caption: "First the inputs are put on the same scale (standardized: 0 means average, 1 means one standard deviation above). Otherwise the bigger number would dominate.", tables: [{ title: "scaled inputs", columns: ["customer", "temp (scaled)", "sun (scaled)"], rows: neuronRows.map(({ d, t, s }) => ({ id: d.customer, cells: [d.customer, r(t), r(s)], state: "new" as const })) }] },
  { caption: `Each input is multiplied by its weight and added up, plus a bias: z = ${DLF.neuronW[0]}×temp + ${DLF.neuronW[1]}×sun ${neuronB < 0 ? "−" : "+"} ${Math.abs(neuronB)}. The weights were learned from all 200 customers.`, tables: [{ title: "weighted sum z", columns: ["customer", "z"], hotCols: [1], rows: neuronRows.map(({ d, z }) => ({ id: d.customer, cells: [d.customer, r(z)], state: "new" as const })) }] },
  { caption: "The activation function turns z into the output. With sigmoid, the output is a probability between 0 and 1. Above 0.5 → predict iced.", tables: [{ title: "output = sigmoid(z)", columns: ["customer", "P(iced)", "prediction", "actual"], hotCols: [1], rows: neuronRows.map(({ d, p }) => ({ id: d.customer, cells: [d.customer, r(p), p >= 0.5 ? "iced" : "hot", d.iced ? "iced" : "hot"], state: (p >= 0.5) === (d.iced === 1) ? ("hit" as const) : ("out" as const) })) }] },
  { caption: `Over all 200 customers this one neuron is right ${pct(Number(DLF.neuronAcc))} of the time (${DLF.neuronAcc}). One neuron is logistic regression: a weighted sum and a squash.`, tables: [{ title: "how good is one neuron?", columns: ["measure", "value"], rows: [{ id: "a", cells: ["accuracy", DLF.neuronAcc], state: "hit" }] }] },
];

// ---------- Layers: many neurons side by side, then stacked ----------
const W1demo = [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]];
const xDemo = [0.5, -0.5];
const hDemo = W1demo.map((w) => Math.tanh(w[0] * xDemo[0] + w[1] * xDemo[1]));
export const layersSteps: AnimStep[] = [
  { caption: `The taste data: did people like a drink, given its strength and sweetness? Liked drinks sit in a round "sweet spot". One neuron draws a straight line, so it only scores ${DLF.oneNeuron}, about what "always no" gets.`, tables: [{ title: "one neuron", columns: ["model", "test accuracy"], rows: [{ id: "1", cells: ["one neuron", DLF.oneNeuron], state: "out" }] }] },
  { caption: "A layer is several neurons that all read the same inputs. Each has its own weights, so each draws its own line. Stack their weights as rows and the layer is one matrix.", tables: [{ title: "hidden layer weights (4 neurons × 2 inputs)", columns: ["neuron", "× strength", "× sweetness"], rows: W1demo.map((w, i) => ({ id: i, cells: [`h${i + 1}`, r(w[0], 1), r(w[1], 1)], state: "new" as const })) }] },
  { caption: "Feed one drink through (scaled strength 0.5, sweetness −0.5). Each hidden neuron answers its own question: \"stronger than average?\", \"weaker?\", \"sweeter?\", \"less sweet?\".", tables: [{ title: "hidden outputs = tanh(W · x)", columns: ["neuron", "output"], hotCols: [1], rows: hDemo.map((h, i) => ({ id: i, cells: [`h${i + 1}`, r(h)], state: "new" as const })) }] },
  { caption: "The output neuron combines those answers. \"Not too strong AND not too weak AND …\" is a closed region: exactly the sweet-spot shape one line can't draw.", tables: [{ title: "output layer", columns: ["reads", "→", "gives"], rows: [{ id: "o", cells: ["h1 … h4", "weighted sum + sigmoid", "P(liked)"], state: "hit" }] }] },
  { caption: `With 8 hidden neurons the network learns the region from data: test accuracy ${DLF.hidden8} instead of ${DLF.oneNeuron}.`, tables: [{ title: "test accuracy", columns: ["model", "accuracy"], rows: [{ id: "1", cells: ["one neuron", DLF.oneNeuron], state: "dim" }, { id: "8", cells: ["8 hidden neurons", DLF.hidden8], state: "hit" }] }] },
];

// ---------- Activation functions ----------
const zs = [-3, -1, 0, 1, 3];
export const activationsSteps: AnimStep[] = [
  { caption: "Each neuron computes z (a weighted sum), then passes it through an activation function. Here are five values of z.", tables: [{ title: "inputs z", columns: ["z", ...zs.map(String)], rows: [{ id: "z", cells: ["z", ...zs.map((z) => r(z))] }] }] },
  { caption: "ReLU keeps positives and turns negatives into 0. Simple, fast, and the default for hidden layers.", tables: [{ title: "ReLU(z) = max(0, z)", columns: ["z", ...zs.map(String)], rows: [{ id: "relu", cells: ["ReLU", ...zs.map((z) => r(ACTS.relu.f(z)))], state: "new" }] }] },
  { caption: "Sigmoid squeezes everything into 0…1 (good for a probability output). Tanh squeezes into −1…1.", tables: [{ title: "squashing functions", columns: ["z", ...zs.map(String)], rows: [{ id: "s", cells: ["sigmoid", ...zs.map((z) => r(ACTS.sigmoid.f(z)))], state: "new" }, { id: "t", cells: ["tanh", ...zs.map((z) => r(ACTS.tanh.f(z)))], state: "new" }] }] },
  { caption: `Why bother? Without an activation, two layers multiply out to one layer: still a straight line. On the taste data: no activation ${DLF.actRows.find((a) => a.act === "identity")?.acc}, ReLU ${DLF.actRows.find((a) => a.act === "relu")?.acc}.`, tables: [{ title: "test accuracy by activation", columns: ["activation", "accuracy"], rows: DLF.actRows.map((a) => ({ id: a.act, cells: [a.act === "identity" ? "none (identity)" : a.act, a.acc], state: a.act === "identity" ? ("out" as const) : ("hit" as const) })) }] },
  { caption: `Sigmoid's slope is at most 0.25. Training multiplies slopes layer by layer, so after 10 sigmoid layers the signal is ${DLF.sig10}: it vanishes. ReLU's slope is 1 for positives, which is why deep networks use it.`, tables: [{ title: "slope multiplied through layers", columns: ["layers", "sigmoid", "ReLU (z > 0)"], rows: [1, 5, 10].map((n) => ({ id: n, cells: [n, 0.25 ** n < 0.001 ? (0.25 ** n).toExponential(1) : r(0.25 ** n, 4), 1], state: n === 10 ? ("out" as const) : undefined })) }] },
];

// ---------- Gradient descent: batch sizes and updates ----------
export const gdSteps: AnimStep[] = [
  { caption: "Training means: measure the loss (how wrong), work out which way each weight should move to lower it (the gradient), take a small step, repeat.", tables: [{ title: "one step", columns: ["step", "what happens"], rows: [["1", "predict a batch of examples"], ["2", "measure the loss"], ["3", "gradient: which way is downhill?"], ["4", "weight −= learning rate × gradient"]].map(([a, b]) => ({ id: a, cells: [a, b] })) }] },
  { caption: "How many examples per step? Full batch: all 200 customers, then one careful step. 10 epochs (passes over the data) = only 10 steps.", tables: [{ title: "full batch", columns: ["batch size", "updates in 10 epochs", "loss"], rows: DLF.batches.slice(0, 1).map((b) => ({ id: b.batch, cells: [b.batch, b.updates, b.loss] })) }] },
  { caption: "Mini-batches of 32: each step is a bit noisier, but there are 7 per epoch. The same 10 passes give 70 updates and a much lower loss.", tables: [{ title: "mini-batch", columns: ["batch size", "updates in 10 epochs", "loss"], rows: DLF.batches.slice(0, 2).map((b, i) => ({ id: b.batch, cells: [b.batch, b.updates, b.loss], state: i === 1 ? ("new" as const) : ("dim" as const) })) }] },
  { caption: "Batch size 1 is stochastic gradient descent in its purest form: 2,000 tiny noisy steps. Mini-batches (32 to 256) are the usual middle ground: fast on hardware, still many updates.", tables: [{ title: "all three", columns: ["batch size", "updates", "loss"], rows: DLF.batches.map((b) => ({ id: b.batch, cells: [b.batch, b.updates, b.loss], state: b.batch === "32" ? ("hit" as const) : undefined })) }] },
  { caption: "The learning rate is the step size. Too small: barely moves. Too large: overshoots and the loss explodes.", tables: [{ title: "taste network, loss after 50 epochs", columns: ["learning rate", "loss"], rows: DLF.lrs.map((l) => ({ id: l.lr, cells: [l.lr, l.loss], state: Number(l.loss) > 1 ? ("out" as const) : l.lr === "0.5" ? ("hit" as const) : undefined })) }] },
];

// ---------- Backpropagation: forward, then backward ----------
export const bp = backpropExample();
export const backpropSteps: AnimStep[] = [
  { caption: "A tiny network: 2 inputs, 2 hidden neurons, 1 output, all sigmoid. Input x = (1, 2), and the right answer is 1.", tables: [{ title: "weights", columns: ["weight", "values"], rows: [{ id: "w1a", cells: ["hidden 1 reads", "0.5, −0.3"] }, { id: "w1b", cells: ["hidden 2 reads", "0.2, 0.8"] }, { id: "w2", cells: ["output reads", "1, −1"] }] }] },
  { caption: `Forward pass: hidden 1 = sigmoid(0.5×1 − 0.3×2) = ${r(bp.h[0], 3)}, hidden 2 = sigmoid(0.2×1 + 0.8×2) = ${r(bp.h[1], 3)}. Output = sigmoid(${r(bp.h[0], 3)} − ${r(bp.h[1], 3)}) = ${r(bp.p, 3)}.`, tables: [{ title: "forward", columns: ["value", "result"], rows: [{ id: "h1", cells: ["hidden 1", r(bp.h[0], 3)], state: "new" }, { id: "h2", cells: ["hidden 2", r(bp.h[1], 3)], state: "new" }, { id: "p", cells: ["output", r(bp.p, 3)], state: "hit" }] }] },
  { caption: `The answer should be 1 but the network said ${r(bp.p, 3)}. Log loss = −log(${r(bp.p, 3)}) = ${r(bp.loss, 3)}. Now go backward: how much did each weight cause this?`, tables: [{ title: "loss", columns: ["value", "result"], rows: [{ id: "l", cells: ["loss", r(bp.loss, 3)], state: "out" }, { id: "e", cells: ["output error (p − y)", r(bp.p - 1, 3)] }] }] },
  { caption: "Output weights: gradient = error × the hidden value it multiplied. Both are negative: increasing these weights would lower the loss.", tables: [{ title: "gradients, output layer", columns: ["weight", "gradient"], rows: bp.g.gW[1][0].map((g, j) => ({ id: j, cells: [`h${j + 1} → output`, r(g, 4)], state: "new" as const })) }] },
  { caption: "Hidden weights: pass the error back through the output weight and the sigmoid's slope (the chain rule), then multiply by the input.", tables: [{ title: "gradients, hidden layer", columns: ["weight", "gradient"], rows: bp.g.gW[0].flatMap((row, i) => row.map((g, j) => ({ id: `${i}${j}`, cells: [`x${j + 1} → h${i + 1}`, r(g, 4)], state: "new" as const }))) }] },
  { caption: `Update every weight: w −= 0.5 × gradient. Run forward again: loss falls from ${r(bp.loss, 3)} to ${r(bp.lossAfter, 2)}. That's one training step.`, tables: [{ title: "after one step", columns: ["", "loss"], rows: [{ id: "b", cells: ["before", r(bp.loss, 3)], state: "dim" }, { id: "a", cells: ["after", r(bp.lossAfter, 2)], state: "hit" }] }] },
];

// ---------- The training loop ----------
export const loopSteps: AnimStep[] = [
  { caption: "Every deep learning project runs the same loop. Before it starts: split the data into training and validation, and set up the model, loss and optimizer.", tables: [{ title: "setup", columns: ["part", "here"], rows: [["data", "300 tastings → 225 train, 75 validation"], ["model", "2 inputs → 8 tanh → 1 sigmoid"], ["loss", "log loss"], ["optimizer", "gradient descent, learning rate 0.1"]].map(([a, b]) => ({ id: a, cells: [a, b] })) }] },
  { caption: "One epoch = one pass over the training data: forward pass, loss, backward pass, update. Then measure the validation loss on data the model never trains on.", tables: [{ title: "inside one epoch", columns: ["step", "code"], rows: [["forward", "p = model(X)"], ["loss", "loss = loss_fn(p, y)"], ["backward", "gradients"], ["update", "optimizer step"], ["check", "validation loss"]].map(([a, b], i) => ({ id: i, cells: [a, b], state: "new" as const })) }] },
  { caption: "Repeat for many epochs. Both losses fall as the network learns the sweet spot.", tables: [{ title: "losses", columns: ["epoch", "train", "validation"], rows: DLF.epochs.slice(0, 3).map((e) => ({ id: e.epoch, cells: [e.epoch, e.train, e.val] })) }] },
  { caption: `Keep the weights from the best validation epoch (${DLF.bestEpoch}, loss ${DLF.bestVal}). If validation loss stops improving for a while, stop early: training longer only memorizes noise.`, tables: [{ title: "losses", columns: ["epoch", "train", "validation"], rows: DLF.epochs.map((e) => ({ id: e.epoch, cells: [e.epoch, e.train, e.val] })).concat([{ id: "best", cells: [`best: ${DLF.bestEpoch}`, "", DLF.bestVal], state: "hit" as const } as never]) }] },
];

// ---------- Embeddings ----------
const C = cooccurrence();
const showItems = ["espresso", "croissant", "matcha", "muffin"];
const E = embeddings2d();
export const embeddingsSteps: AnimStep[] = [
  { caption: `A model can't read "espresso". The simplest fix is one-hot: a list of ${ITEMS.length} zeros with a 1 in the item's own spot. Every item is equally different from every other one.`, tables: [{ title: "one-hot (first 3 of 14 spots)", columns: ["item", ...ITEMS.slice(0, 3)], rows: showItems.map((n) => ({ id: n, cells: [n, ...ITEMS.slice(0, 3).map((it) => (it === n ? 1 : 0))] })) }] },
  { caption: "Better: learn from how items are used. Count how often two items land in the same basket. Espresso is bought with croissants; matcha with porridge.", tables: [{ title: "baskets together", columns: ["item", ...showItems], rows: showItems.map((a) => ({ id: a, cells: [a, ...showItems.map((b) => (a === b ? "–" : C[ITEMS.indexOf(a)][ITEMS.indexOf(b)]))] })) }] },
  { caption: "Squeeze those counts into a short list of numbers per item: its embedding. Here just 2 numbers, so we can draw them. Real models use hundreds.", tables: [{ title: "2-number embeddings", columns: ["item", "d1", "d2"], rows: showItems.map((n) => { const v = E.find((e) => e.name === n)!.v; return { id: n, cells: [n, r(v[0]), r(v[1])], state: "new" as const }; }) }] },
  { caption: "Items bought by the same kind of customer end up pointing the same way. Cosine similarity (1 = same direction) finds neighbors. Nobody labeled any groups.", tables: [{ title: "nearest to espresso", columns: ["item", "similarity"], rows: nearestItems("espresso").map((n) => ({ id: n.name, cells: [n.name, r(n.sim)], state: "hit" as const })) }] },
];

// ---------- CNNs: slide a kernel, then pool ----------
const V = KERNELS.vertical.k;
export const convMap = conv2d(SEVEN, V);
export const pooled = maxPool(convMap);
const cell = (v: number) => (v === 0 ? "·" : r(v, 0));
export const cnnSteps: AnimStep[] = [
  { caption: "An image is a grid of numbers. This 8 × 8 \"7\": 1 = ink, 0 = paper.", tables: [{ title: "image", columns: Array.from({ length: 8 }, (_, j) => String(j + 1)), rows: SEVEN.map((row, i) => ({ id: i, cells: row.map((v) => (v ? "■" : "·")) })) }] },
  { caption: "A kernel is a tiny 3 × 3 grid of weights. This one is +1 on the left, −1 on the right: it responds where ink is on the left but not the right, a vertical edge.", tables: [{ title: "vertical-edge kernel", columns: ["", "", ""], rows: V.map((row, i) => ({ id: i, cells: row.map((v) => r(v, 0)), state: "new" as const })) }] },
  { caption: "Slide the kernel over every 3 × 3 patch. At each stop: multiply the 9 pairs and add them. 8 − 3 + 1 = 6, so the output (a feature map) is 6 × 6.", tables: [{ title: "feature map", columns: Array.from({ length: 6 }, (_, j) => String(j + 1)), rows: convMap.map((row, i) => ({ id: i, cells: row.map(cell), state: row.some((v) => Math.abs(v) >= 2) ? ("new" as const) : undefined })) }] },
  { caption: "Max pooling keeps the strongest response in each 2 × 2 block: half the width, half the height, and small shifts in the drawing no longer matter.", tables: [{ title: "after 2 × 2 max pooling", columns: ["1", "2", "3"], rows: pooled.map((row, i) => ({ id: i, cells: row.map(cell), state: "hit" as const })) }] },
  { caption: `The same 9 weights are reused at every position. That's why a CNN needs far fewer weights than a dense layer: ${DLF.convWeights} vs ${DLF.denseWeights} for one 224 × 224 color image.`, tables: [{ title: "weights", columns: ["layer", "weights"], rows: [{ id: "d", cells: ["dense, 64 neurons", DLF.denseWeights], state: "out" }, { id: "c", cells: ["64 conv kernels (3 × 3 × 3)", DLF.convWeights], state: "hit" }] }] },
];

// ---------- Transformers: attention for "it" ----------
const q = QK.it.q;
const raw = SENTENCE.map((w) => QK[w].k.reduce((s, k, i) => s + k * q[i], 0));
export const itWeights = attention("it");
export const transformersSteps: AnimStep[] = [
  { caption: "\"Maya ordered a latte but it was cold.\" What does \"it\" mean? A transformer lets every word look at every other word to decide.", tables: [{ title: "the sentence", columns: SENTENCE.map((_, i) => String(i + 1)), rows: [{ id: "s", cells: SENTENCE }] }] },
  { caption: "Each word gets a query (\"what am I looking for?\") and a key (\"what do I offer?\"). Score = query of \"it\" · key of each word.", tables: [{ title: "scores for \"it\" (q · k)", columns: ["word", "score"], rows: SENTENCE.map((w, i) => ({ id: w, cells: [w, r(raw[i])], state: raw[i] === Math.max(...raw) ? ("hit" as const) : undefined })) }] },
  { caption: `Divide by √(key length) = √3 to keep scores tame, then softmax turns them into weights that add up to 1.`, tables: [{ title: "attention weights for \"it\"", columns: ["word", "weight"], hotCols: [1], rows: SENTENCE.map((w, i) => ({ id: w, cells: [w, r(itWeights[i])], state: w === "latte" ? ("hit" as const) : ("new" as const) })) }] },
  { caption: `"it" pays ${pct(itWeights[3])} of its attention to "latte". Its new meaning is a weighted mix of the words' values, mostly latte's. Stack many such layers and you get a transformer.`, tables: [{ title: "where \"it\" looks", columns: ["word", "weight"], rows: SENTENCE.map((w, i) => ({ id: w, cells: [w, r(itWeights[i])] })).sort((a, b) => Number(String(b.cells[1]).replace("−", "-")) - Number(String(a.cells[1]).replace("−", "-"))).slice(0, 3).map((x, i) => ({ ...x, state: i === 0 ? ("hit" as const) : undefined })) }] },
];
