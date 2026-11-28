/** Step data for the Data basics track's "Explain with animation". */
import type { AnimStep } from "../../components/animations/StepAnimation";
import { orders, orderCells, ORDER_COLUMNS } from "../datasets";
import { days, londonCups, tokyoCups, teamSalaries, founderSalary } from "../basics";
import { mean, median, round, sum } from "../../lib/stats";

const receipts = orders.slice(0, 3).map((o) => `Order ${o.order_id}: one ${o.product.toLowerCase()} sold in ${o.city} for $${o.amount}`);

export const whatIsDataSteps: AnimStep[] = [
  { caption: "Every time something happens, someone can write it down. Here are three sales, written as notes.", tables: [{ title: "notes", columns: ["what happened"], rows: receipts.map((r, i) => ({ id: i, cells: [r] })) }] },
  { caption: "Notes are hard for a computer to add up. So we split each note into the same few facts.", tables: [{ title: "notes", columns: ["what happened"], rows: receipts.map((r, i) => ({ id: i, cells: [r], state: "dim" as const })) }, { title: "the same facts, in columns", columns: ORDER_COLUMNS, rows: orders.slice(0, 3).map((o) => ({ id: o.order_id, cells: orderCells(o), state: "new" as const })) }] },
  { caption: "Now every sale has the same shape. That's data: facts about things that happened, stored so a computer can use them.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: orders.slice(0, 3).map((o) => ({ id: o.order_id, cells: orderCells(o) })) }] },
  { caption: "Five more sales arrive. They fit the same shape, so the table just grows. Real tables grow to millions of rows.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: orders.map((o, i) => ({ id: o.order_id, cells: orderCells(o), state: i >= 3 ? ("new" as const) : undefined })) }] },
];

const rows = (state?: (i: number) => "hit" | "dim" | undefined) => orders.map((o, i) => ({ id: o.order_id, cells: orderCells(o), state: state?.(i) }));
export const rowsColumnsSteps: AnimStep[] = [
  { caption: "This is a table. It's like one sheet in a spreadsheet.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: rows() }] },
  { caption: "A row is one thing: here, one sale. Row 3 is the sale of a coffee in Tokyo.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: rows((i) => (i === 2 ? "hit" : "dim")) }] },
  { caption: "A column is one kind of fact, the same for every row. This is the amount column.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: rows(), hotCols: [3] }] },
  { caption: "Where a row and a column meet is a cell: one single value. The amount of sale 3 is 60.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: rows((i) => (i === 2 ? "hit" : "dim")), hotCols: [3] }] },
  { caption: "order_id is different for every row. A column like this is a key: it lets you point at exactly one row.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: rows(), hotCols: [0] }] },
];

export const typesSteps: AnimStep[] = [
  { caption: "Every column holds one type of data. The type decides what you can do with it.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: rows() }] },
  { caption: "amount is a number. You can add it up, average it and compare it.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: rows(), hotCols: [3] }] },
  { caption: "city and product are categories: a small set of labels. You count them and group by them, but never add them up.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: rows(), hotCols: [1, 2] }] },
  { caption: "order_id looks like a number, but it's really a label. The average order_id means nothing.", tables: [{ title: "orders", columns: ORDER_COLUMNS, rows: rows(), hotCols: [0] }] },
];

export const questionsSteps: AnimStep[] = [
  { caption: "Maya's manager asks: \"How is London doing?\" That's too vague to answer with data.", tables: [{ title: "turning a question into a data question", columns: ["part", "answer"], rows: [{ id: "q", cells: ["Question", "How is London doing?"], state: "dim" }] }] },
  { caption: "First pick a measure: a number you can calculate. Here: cups of coffee sold.", tables: [{ title: "turning a question into a data question", columns: ["part", "answer"], rows: [{ id: "q", cells: ["Question", "How is London doing?"], state: "dim" }, { id: "m", cells: ["Measure", "cups sold per day"], state: "new" }] }] },
  { caption: "Then a time period and a comparison. A number means little alone; it needs something to compare with.", tables: [{ title: "turning a question into a data question", columns: ["part", "answer"], rows: [{ id: "q", cells: ["Question", "How is London doing?"], state: "dim" }, { id: "m", cells: ["Measure", "cups sold per day"] }, { id: "t", cells: ["Time period", "last week"], state: "new" }, { id: "c", cells: ["Compared with", "Tokyo, same week"], state: "new" }] }] },
  { caption: "Now it's a question data can answer: \"How many cups did London sell per day last week, compared with Tokyo?\"", tables: [{ title: "turning a question into a data question", columns: ["part", "answer"], rows: [{ id: "q", cells: ["Data question", "Cups per day in London last week vs Tokyo"], state: "hit" }, { id: "m", cells: ["Measure", "cups sold per day"] }, { id: "t", cells: ["Time period", "last week"] }, { id: "c", cells: ["Compared with", "Tokyo, same week"] }] }] },
];

const week = (cups: number[], state?: (v: number) => "hit" | "dim" | undefined) => days.map((d, i) => ({ id: d, cells: [d, cups[i]] as (string | number)[], state: state?.(cups[i]) }));
const sortedLondon = days.map((d, i) => ({ d, v: londonCups[i] })).sort((a, b) => a.v - b.v);
export const averagesSteps: AnimStep[] = [
  { caption: "Cups of coffee sold at the London shop, every day for a week.", tables: [{ title: "London, one week", columns: ["day", "cups"], rows: week(londonCups) }] },
  { caption: `Mean (the usual "average"): add them all up. The total is ${sum(londonCups)} cups.`, tables: [{ title: "London, one week", columns: ["day", "cups"], rows: [...week(londonCups), { id: "total", cells: ["total", sum(londonCups)], state: "new" }], hotCols: [1] }] },
  { caption: `Then divide by the number of days: ${sum(londonCups)} ÷ ${londonCups.length} = ${mean(londonCups)} cups on an average day.`, tables: [{ title: "London, one week", columns: ["day", "cups"], rows: [...week(londonCups), { id: "total", cells: ["total", sum(londonCups)] }, { id: "mean", cells: ["mean", mean(londonCups)], state: "new" }] }] },
  { caption: "Median: sort the days from smallest to biggest.", tables: [{ title: "sorted", columns: ["day", "cups"], rows: sortedLondon.map(({ d, v }) => ({ id: d, cells: [d, v] })) }] },
  { caption: `The median is the one in the middle: ${median(londonCups)} cups. Half the days sold less, half sold more. It's lower than the mean because the busy weekend pulls the mean up.`, tables: [{ title: "sorted", columns: ["day", "cups"], rows: sortedLondon.map(({ d, v }, i) => ({ id: d, cells: [d, v], state: i === 3 ? ("hit" as const) : ("dim" as const) })) }] },
];

export const spreadSteps: AnimStep[] = [
  { caption: "Two shops, one week. London and Tokyo both sold 350 cups, so both have a mean of 50 a day.", tables: [{ title: "cups per day", columns: ["day", "London", "Tokyo"], rows: days.map((d, i) => ({ id: d, cells: [d, londonCups[i], tokyoCups[i]] })) }] },
  { caption: `But look at the days. Tokyo stays close to 50. London swings from ${Math.min(...londonCups)} to ${Math.max(...londonCups)}.`, tables: [{ title: "cups per day", columns: ["day", "London", "Tokyo"], rows: days.map((d, i) => ({ id: d, cells: [d, londonCups[i], tokyoCups[i]], state: Math.abs(londonCups[i] - 50) >= 10 ? ("hit" as const) : undefined })) }] },
  { caption: "Spread measures how far values sit from the middle. The simplest is the range: biggest minus smallest.", tables: [{ title: "spread", columns: ["shop", "mean", "smallest", "biggest", "range"], rows: [
    { id: "L", cells: ["London", mean(londonCups), Math.min(...londonCups), Math.max(...londonCups), Math.max(...londonCups) - Math.min(...londonCups)], state: "new" },
    { id: "T", cells: ["Tokyo", mean(tokyoCups), Math.min(...tokyoCups), Math.max(...tokyoCups), Math.max(...tokyoCups) - Math.min(...tokyoCups)], state: "new" },
  ], hotCols: [4] }] },
  { caption: "Same mean, very different shops. Tokyo needs the same milk order every day. London needs extra for the weekend.", tables: [{ title: "spread", columns: ["shop", "mean", "range"], rows: [
    { id: "L", cells: ["London", mean(londonCups), Math.max(...londonCups) - Math.min(...londonCups)], state: "hit" },
    { id: "T", cells: ["Tokyo", mean(tokyoCups), Math.max(...tokyoCups) - Math.min(...tokyoCups)] },
  ] }] },
];

const salaryRows = (vals: number[]) => vals.map((v, i) => ({ id: i, cells: [i === 5 ? "founder" : `person ${i + 1}`, v] as (string | number)[], state: i === 5 ? ("new" as const) : undefined }));
export const outlierSteps = {
  before: { mean: mean(teamSalaries), median: median(teamSalaries) },
  after: { mean: round(mean([...teamSalaries, founderSalary]), 1), median: median([...teamSalaries, founderSalary]) },
};
export const salarySteps: AnimStep[] = [
  { caption: `A team of 5. Salaries in $ thousands. Mean ${outlierSteps.before.mean}, median ${outlierSteps.before.median}.`, tables: [{ title: "salaries ($k)", columns: ["who", "salary"], rows: salaryRows(teamSalaries) }] },
  { caption: `Add the founder, who earns ${founderSalary}. The mean jumps to ${outlierSteps.after.mean}, more than anyone else on the team earns. The median barely moves: ${outlierSteps.after.median}.`, tables: [{ title: "salaries ($k)", columns: ["who", "salary"], rows: salaryRows([...teamSalaries, founderSalary]) }] },
];

export const probabilitySteps: AnimStep[] = [
  { caption: "A fair die has 6 sides. Each side is one possible outcome.", tables: [{ title: "one die", columns: ["outcome", "ways"], rows: [1, 2, 3, 4, 5, 6].map((n) => ({ id: n, cells: [n, 1] })) }] },
  { caption: "Probability = ways to get what you want ÷ all possible outcomes. Rolling a 6: 1 way out of 6, so 1/6 ≈ 16.7%.", tables: [{ title: "one die", columns: ["outcome", "ways"], rows: [1, 2, 3, 4, 5, 6].map((n) => ({ id: n, cells: [n, 1], state: n === 6 ? ("hit" as const) : ("dim" as const) })) }] },
  { caption: "Rolling an even number: 2, 4 or 6. That's 3 ways out of 6, so 3/6 = 50%.", tables: [{ title: "one die", columns: ["outcome", "ways"], rows: [1, 2, 3, 4, 5, 6].map((n) => ({ id: n, cells: [n, 1], state: n % 2 === 0 ? ("hit" as const) : ("dim" as const) })) }] },
  { caption: "Two dice: 6 × 6 = 36 possible pairs. A total of 7 can happen 6 ways, more than any other total. So 7 has the best chance: 6/36 ≈ 16.7%.", tables: [{ title: "two dice: ways to make each total", columns: ["total", "ways", "chance"], rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((t) => { const w = 6 - Math.abs(7 - t); return { id: t, cells: [t, w, `${round((w / 36) * 100, 1)}%`], state: t === 7 ? ("hit" as const) : undefined }; }) }] },
];
