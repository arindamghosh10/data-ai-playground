/** Step data for the Statistics track's animations. Every number comes from the real data (checked by tests). */
import type { AnimStep } from "../../components/animations/StepAnimation";
import { abTest, AB, COFFEE_ORDERS, mean, median, LONDON_DAYS, rng, sample, waits } from "../../lib/statdata";
import { LONDON20, OBSERVED, shuffleDiffs, TOKYO20, WAIT_MEAN, WAIT_SD } from "../../lib/statlab";

const f2 = (v: number) => v.toFixed(2);

// Distributions: seven orders, then one big office order.
const seven = [4.5, 5.2, 6.1, 6.5, 7.0, 8.4, 9.9];
const withBig = [...seven, 96];
export const distNumbers = { mean7: mean(seven), median7: median(seven), mean8: mean(withBig), median8: median(withBig) };
const orderRows = (v: number[], hi?: number) => v.map((x, i) => ({ id: "o" + i, cells: [`$${x.toFixed(2)}`], state: i === hi ? ("hit" as const) : undefined }));
export const distributionsSteps: AnimStep[] = [
  { caption: "Seven orders, sorted from smallest to largest. A distribution is simply how values like these are spread out.", tables: [{ title: "orders (sorted)", columns: ["amount"], rows: orderRows(seven) }] },
  { caption: `The median is the middle value: the 4th of 7, $${f2(distNumbers.median7)}. The mean adds them all and divides by 7: $${f2(distNumbers.mean7)}. Here they're close.`, tables: [{ title: "orders (sorted)", columns: ["amount"], rows: orderRows(seven, 3) }, { title: "summary", columns: ["measure", "value"], rows: [{ id: "md", cells: ["median", `$${f2(distNumbers.median7)}`], state: "new" }, { id: "mn", cells: ["mean", `$${f2(distNumbers.mean7)}`], state: "new" }] }] },
  { caption: `Add one $96 office order. The mean jumps to $${f2(distNumbers.mean8)}; the median only moves to $${f2(distNumbers.median8)}. A long tail on one side (skew) pulls the mean toward it.`, tables: [{ title: "orders (sorted)", columns: ["amount"], rows: [...orderRows(seven), { id: "big", cells: ["$96.00"], state: "new" }] }, { title: "summary", columns: ["measure", "value"], rows: [{ id: "md", cells: ["median", `$${f2(distNumbers.median8)}`] }, { id: "mn", cells: ["mean", `$${f2(distNumbers.mean8)}`], state: "hit" }] }] },
];

// The normal curve: the 68–95–99.7 rule with the real wait times.
const band = (k: number) => `${(WAIT_MEAN - k * WAIT_SD).toFixed(1)} to ${(WAIT_MEAN + k * WAIT_SD).toFixed(1)} min`;
export const normalSteps: AnimStep[] = [
  { caption: `Wait times have a mean of ${f2(WAIT_MEAN)} min and a standard deviation (std) of ${f2(WAIT_SD)} min. A normal curve needs only these two numbers.`, tables: [{ title: "the curve's settings", columns: ["setting", "value"], rows: [{ id: "m", cells: ["mean (center)", `${f2(WAIT_MEAN)} min`], state: "new" }, { id: "s", cells: ["std (spread)", `${f2(WAIT_SD)} min`], state: "new" }] }] },
  { caption: "About 68% of values fall within 1 std of the mean…", tables: [{ title: "the 68–95–99.7 rule", columns: ["range", "minutes", "share"], rows: [{ id: "1", cells: ["mean ± 1 std", band(1), "≈ 68%"], state: "new" }] }] },
  { caption: "…about 95% within 2 std, and almost all (99.7%) within 3 std.", tables: [{ title: "the 68–95–99.7 rule", columns: ["range", "minutes", "share"], rows: [{ id: "1", cells: ["mean ± 1 std", band(1), "≈ 68%"] }, { id: "2", cells: ["mean ± 2 std", band(2), "≈ 95%"], state: "new" }, { id: "3", cells: ["mean ± 3 std", band(3), "≈ 99.7%"], state: "new" }] }] },
  { caption: `A z-score says how many std a value is from the mean. A 7-minute wait: (7 − ${f2(WAIT_MEAN)}) ÷ ${f2(WAIT_SD)} = ${((7 - WAIT_MEAN) / WAIT_SD).toFixed(2)}. Beyond 2: unusual.`, tables: [{ title: "z-scores", columns: ["wait", "z"], rows: [3, 4.2, 5.5, 7].map((w) => ({ id: "w" + w, cells: [`${w} min`, ((w - WAIT_MEAN) / WAIT_SD).toFixed(2)], state: w === 7 ? ("hit" as const) : undefined })) }] },
];

// Sampling: a real random sample of 5 orders and the means of 4 real samples of 30.
const five = sample(COFFEE_ORDERS, 5, rng(1));
const r30 = rng(2);
export const fourMeans = [0, 1, 2, 3].map(() => mean(sample(waits, 30, r30)));
export const samplingSteps: AnimStep[] = [
  { caption: "The population is everything you want to know about: here, all 600 orders. Usually it's too big or too costly to measure all of it.", tables: [{ title: "population", columns: ["what", "value"], rows: [{ id: "n", cells: ["orders", 600] }, { id: "m", cells: ["true mean wait", `${f2(WAIT_MEAN)} min`], state: "new" }] }] },
  { caption: "A sample is a part you actually measure. Pick it at random, so every order has the same chance to be chosen.", tables: [{ title: "a random sample", columns: ["order", "wait"], rows: five.map((o, i) => ({ id: "s" + i, cells: [`#${o.order_id}`, `${o.wait_min} min`], state: "new" as const })) }] },
  { caption: "Each sample gives a slightly different mean. That variation is called sampling error. It's normal, not a mistake.", tables: [{ title: "different samples, different means", columns: ["sample", "mean wait"], rows: fourMeans.map((m, i) => ({ id: "m" + i, cells: [`sample ${i + 1} (30 orders)`, `${f2(m)} min`], state: "new" as const })) }] },
  { caption: `The sample means cluster around the true mean. Their typical distance from it, the standard error, is std ÷ √n: ${f2(WAIT_SD)} ÷ √30 = ${(WAIT_SD / Math.sqrt(30)).toFixed(3)} min for samples of 30.`, tables: [{ title: "standard error = std ÷ √n", columns: ["sample size n", "standard error"], rows: [5, 30, 100].map((n) => ({ id: "n" + n, cells: [n, `${(WAIT_SD / Math.sqrt(n)).toFixed(3)} min`], state: n === 30 ? ("hit" as const) : undefined })) }] },
];

// Confidence intervals (the lesson's sample: 50 orders, mean 4.38, standard error 0.155).
export const CI_EXAMPLE = { mean: 4.38, se: 0.155 };
const ci = (z: number) => `${(CI_EXAMPLE.mean - z * CI_EXAMPLE.se).toFixed(2)} to ${(CI_EXAMPLE.mean + z * CI_EXAMPLE.se).toFixed(2)} min`;
export const ciSteps: AnimStep[] = [
  { caption: `Our sample of 50 orders has a mean wait of ${CI_EXAMPLE.mean} min. That's one guess, and it's surely a little off.`, tables: [{ title: "from the sample", columns: ["what", "value"], rows: [{ id: "m", cells: ["sample mean", `${CI_EXAMPLE.mean} min`], state: "new" }] }] },
  { caption: `The standard error (std ÷ √50) says how far off a sample mean typically is: ${CI_EXAMPLE.se} min.`, tables: [{ title: "from the sample", columns: ["what", "value"], rows: [{ id: "m", cells: ["sample mean", `${CI_EXAMPLE.mean} min`] }, { id: "se", cells: ["standard error", `${CI_EXAMPLE.se} min`], state: "new" }] }] },
  { caption: `A 95% interval reaches 1.96 standard errors each way: ${ci(1.96)}. More confidence needs a wider net.`, tables: [{ title: "intervals", columns: ["confidence", "multiplier", "interval"], rows: [{ id: "90", cells: ["90%", 1.645, ci(1.645)] }, { id: "95", cells: ["95%", 1.96, ci(1.96)], state: "hit" }, { id: "99", cells: ["99%", 2.576, ci(2.576)] }] }] },
  { caption: `The true mean (${f2(WAIT_MEAN)} min) is inside. "95%" means this method catches the truth in about 95 of 100 samples.`, tables: [{ title: "check", columns: ["what", "value"], rows: [{ id: "ci", cells: ["95% interval", ci(1.96)] }, { id: "t", cells: ["true mean", `${f2(WAIT_MEAN)} min`], state: "hit" }] }] },
];

// Correlation vs causation (LONDON_DAYS).
const days = LONDON_DAYS.slice(0, 5);
export const correlationSteps: AnimStep[] = [
  { caption: "Iced drinks and park visitors rise and fall together. Does one cause the other?", tables: [{ title: "London days", columns: ["day", "iced", "park"], rows: days.map((d) => ({ id: d.day, cells: [`Nov ${d.day}`, d.iced_drinks, d.park_visitors] })) }] },
  { caption: "Add the temperature. Warm days have more of both: temperature is a third variable (a confounder) that drives them.", tables: [{ title: "London days", columns: ["day", "°C", "iced", "park"], hotCols: [1], rows: [...days].sort((a, b) => a.temp_c - b.temp_c).map((d) => ({ id: d.day, cells: [`Nov ${d.day}`, d.temp_c, d.iced_drinks, d.park_visitors], state: "new" as const })) }] },
  { caption: "Correlation shows that things move together. Causation needs more: an experiment, or a strong reason plus ruling out third variables.", tables: [{ title: "what drives what", columns: ["from", "to", "causal?"], rows: [["temperature", "iced drinks", "yes"], ["temperature", "park visitors", "yes"], ["iced drinks", "park visitors", "no"]].map((r, i) => ({ id: "c" + i, cells: r, state: i === 2 ? ("hit" as const) : ("new" as const) })) }] },
];

// Hypothesis test (permutation).
export const hypothesisSteps: AnimStep[] = [
  { caption: `London's first 20 orders waited ${mean(LONDON20).toFixed(3)} min on average, Tokyo's ${mean(TOKYO20).toFixed(3)} min: a gap of ${OBSERVED.toFixed(3)} min. Real, or luck?`, tables: [{ title: "what we saw", columns: ["city", "orders", "mean wait"], rows: [{ id: "l", cells: ["London", 20, `${mean(LONDON20).toFixed(3)} min`] }, { id: "t", cells: ["Tokyo", 20, `${mean(TOKYO20).toFixed(3)} min`] }, { id: "d", cells: ["gap", "", `${OBSERVED.toFixed(3)} min`], state: "hit" }] }] },
  { caption: "Start by assuming there's no real difference (the null hypothesis). Then the city labels are arbitrary.", tables: [{ title: "null hypothesis", columns: ["claim"], rows: [{ id: "h0", cells: ["City makes no difference to wait time"], state: "new" }] }] },
  { caption: "So shuffle the labels and recompute the gap. Do it thousands of times to see what gaps chance alone produces.", tables: [{ title: "shuffled gaps", columns: ["shuffle", "gap"], rows: [...shuffleDiffs(rng(5), 4).map((d, i) => [String(i + 1), `${d >= 0 ? "+" : "−"}${f2(Math.abs(d))}`]), ["…", "…"]].map((r, i) => ({ id: "s" + i, cells: r, state: "new" as const })) }] },
  { caption: "The p-value is the share of shuffles with a gap at least as big as ours. Here it's large (about 0.59): chance easily explains the gap, so we can't claim a difference.", tables: [{ title: "decision", columns: ["p-value", "meaning"], rows: [{ id: "small", cells: ["below 0.05", "unlikely by chance: evidence of a difference"] }, { id: "big", cells: ["0.05 or more", "could be chance: no evidence"], state: "hit" }] }] },
];

// A/B test.
const ab = abTest(AB.a, AB.b);
export const abNumbers = { pa: ab.pa, pb: ab.pb, lift: ab.lift, p: ab.p, low: ab.low, high: ab.high, z: ab.z };
const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
export const abSteps: AnimStep[] = [
  { caption: "Plan first: one change (an “Order again” button), one main metric (conversion: orders ÷ visitors), and the sample size you'll need.", tables: [{ title: "the plan", columns: ["item", "decision"], rows: [["change", "one-tap “Order again”"], ["metric", "conversion rate"], ["decide with", "p < 0.05"]].map((r, i) => ({ id: "p" + i, cells: r, state: "new" as const })) }] },
  { caption: "Split visitors at random: each sees A (current) or B (new). Randomness makes the groups alike in everything except the change.", tables: [{ title: "random split", columns: ["version", "visitors"], rows: [{ id: "a", cells: ["A", AB.a.visitors.toLocaleString("en-US")], state: "new" }, { id: "b", cells: ["B", AB.b.visitors.toLocaleString("en-US")], state: "new" }] }] },
  { caption: `Measure: A converts ${pct(ab.pa)}, B ${pct(ab.pb)}.`, tables: [{ title: "results", columns: ["version", "visitors", "orders", "rate"], rows: [{ id: "a", cells: ["A", AB.a.visitors.toLocaleString("en-US"), AB.a.orders, pct(ab.pa)] }, { id: "b", cells: ["B", AB.b.visitors.toLocaleString("en-US"), AB.b.orders, pct(ab.pb)], state: "hit" }] }] },
  { caption: `Test: p = ${ab.p.toFixed(4)}, below 0.05, and the 95% interval for the difference (${pct(ab.low)} to ${pct(ab.high)}) is above zero. Ship B.`, tables: [{ title: "decision", columns: ["check", "result"], rows: [{ id: "p", cells: ["p-value", ab.p.toFixed(4)], state: "new" }, { id: "ci", cells: ["95% CI", `+${pct(ab.low)} to +${pct(ab.high)}`], state: "new" }, { id: "d", cells: ["verdict", "B wins"], state: "hit" }] }] },
];

