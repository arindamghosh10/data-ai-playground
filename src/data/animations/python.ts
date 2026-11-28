/** Step data for the Python track's "Explain with animation". */
import type { AnimStep } from "../../components/animations/StepAnimation";

const prog = [
  ['print("Hello, data!")', "Shows the text inside the quotes", "Hello, data!"],
  ["print(2 + 3)", "Works out 2 + 3, then shows it", "5"],
  ["print(670 / 8)", "Works out 670 ÷ 8, then shows it", "83.75"],
];
export const setupSteps: AnimStep[] = [
  { caption: "A Python program is a list of instructions. Python reads them from top to bottom, one line at a time.", tables: [{ title: "your program", columns: ["line", "code"], rows: prog.map((p, i) => ({ id: i, cells: [i + 1, p[0]] })) }] },
  ...prog.map((_, k) => ({
    caption: `Line ${k + 1}: ${prog[k][1].toLowerCase()}.`,
    tables: [
      { title: "your program", columns: ["line", "code"], rows: prog.map((p, i) => ({ id: i, cells: [i + 1, p[0]], state: i === k ? ("hit" as const) : i < k ? undefined : ("dim" as const) })) },
      { title: "output", columns: ["what you see"], rows: prog.slice(0, k + 1).map((p, i) => ({ id: "o" + i, cells: [p[2]], state: i === k ? ("new" as const) : undefined })) },
    ],
  })),
];

type V = [string, string | number, string];
const box = (vars: V[], hit?: string, fresh?: string) => ({ title: "Python's memory", columns: ["name", "value", "type"], rows: vars.map(([n, v, t]) => ({ id: n, cells: [n, v, t], state: n === fresh ? ("new" as const) : n === hit ? ("hit" as const) : undefined })) });
export const variableSteps: AnimStep[] = [
  { caption: 'city = "London" creates a box called city and puts the text "London" in it.', tables: [box([["city", '"London"', "str (text)"]], undefined, "city")] },
  { caption: "cups = 42 makes another box. 42 has no decimal point, so it's an int (whole number).", tables: [box([["city", '"London"', "str (text)"], ["cups", 42, "int (whole number)"]], undefined, "cups")] },
  { caption: "price = 3.5 has a decimal point, so it's a float.", tables: [box([["city", '"London"', "str (text)"], ["cups", 42, "int (whole number)"], ["price", 3.5, "float (decimal)"]], undefined, "price")] },
  { caption: "revenue = cups * price: Python looks inside both boxes, multiplies 42 × 3.5, and stores 147.0 in a new box.", tables: [box([["city", '"London"', "str (text)"], ["cups", 42, "int (whole number)"], ["price", 3.5, "float (decimal)"], ["revenue", "147.0", "float (decimal)"]], undefined, "revenue")] },
  { caption: "cups = 50 replaces what's in the box. revenue doesn't change by itself: it was worked out earlier, with 42.", tables: [box([["city", '"London"', "str (text)"], ["cups", 50, "int (whole number)"], ["price", 3.5, "float (decimal)"], ["revenue", "147.0", "float (decimal)"]], "cups")] },
];

const word = "new york";
const chars = (pick: (i: number) => boolean) => ({ title: 'city = "new york"', columns: ["character", "position", "from the end"], rows: [...word].map((c, i) => ({ id: i, cells: [c === " " ? "(space)" : c, i, i - word.length], state: pick(i) ? ("hit" as const) : undefined })) });
export const stringSteps: AnimStep[] = [
  { caption: "A string is text: a row of characters. Each one has a position, and counting starts at 0.", tables: [chars(() => false)] },
  { caption: 'city[0] is the first character: "n". city[-1] counts from the end: "k".', tables: [chars((i) => i === 0 || i === word.length - 1)] },
  { caption: 'city[4:8] is a slice: from position 4 up to (not including) 8. That gives "york".', tables: [chars((i) => i >= 4 && i < 8)] },
  { caption: `len(city) counts every character, including the space: ${word.length}.`, tables: [chars(() => true)] },
];
