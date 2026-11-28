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

// ---------- Lists & dictionaries ----------
const listRows = (vals: number[], fresh = -1) => vals.map((v, i) => ({ id: "l" + i, cells: [i, v], state: i === fresh ? ("new" as const) : undefined }));
export const listSteps: AnimStep[] = [
  { caption: "amounts = [120, 80, 60, 90] is a list: values in order. Each has a position, starting at 0.", tables: [{ title: "amounts", columns: ["position", "value"], rows: listRows([120, 80, 60, 90]) }] },
  { caption: "amounts.append(160) adds a value to the end. Position 4 appears.", tables: [{ title: "amounts", columns: ["position", "value"], rows: listRows([120, 80, 60, 90, 160], 4) }] },
  { caption: "A dictionary stores values by name (key) instead of position. order[\"city\"] gives London.", tables: [{ title: "order", columns: ["key", "value"], rows: [["id", 5], ["city", "London"], ["amount", 160]].map(([k, v]) => ({ id: String(k), cells: [k, v], state: k === "city" ? ("hit" as const) : undefined })) }] },
  { caption: "order[\"product\"] = \"Coffee\" adds a new key. A list of dictionaries like this is how a table looks in plain Python.", tables: [{ title: "order", columns: ["key", "value"], rows: [["id", 5], ["city", "London"], ["amount", 160], ["product", "Coffee"]].map(([k, v]) => ({ id: String(k), cells: [k, v], state: k === "product" ? ("new" as const) : undefined })) }] },
];

// ---------- If / else ----------
const branch = (amount: number, pick: number) => ({ title: `amount = ${amount}`, columns: ["question", "answer", "prints"], rows: [
  { id: "if", cells: ["amount > 100?", amount > 100 ? "True" : "False", amount > 100 ? "Big order" : ""], state: pick === 0 ? ("hit" as const) : pick > 0 ? ("dim" as const) : undefined },
  { id: "elif", cells: ["amount > 50?", amount > 100 ? "(skipped)" : amount > 50 ? "True" : "False", !(amount > 100) && amount > 50 ? "Medium order" : ""], state: pick === 1 ? ("hit" as const) : pick === 2 ? ("dim" as const) : undefined },
  { id: "else", cells: ["else", amount > 50 ? "(skipped)" : "runs", amount <= 50 ? "Small order" : ""], state: pick === 2 ? ("hit" as const) : undefined },
] });
export const ifSteps: AnimStep[] = [
  { caption: "With amount = 120, Python asks the first question: is it more than 100? Yes, so it prints Big order and skips the rest.", tables: [branch(120, 0)] },
  { caption: "With amount = 80, the first answer is False, so Python asks the elif question. True: Medium order.", tables: [branch(80, 1)] },
  { caption: "With amount = 40, both questions are False, so the else block runs: Small order. Exactly one branch runs every time.", tables: [branch(40, 2)] },
];

// ---------- Loops ----------
const vals = [120, 80, 60, 90, 160, 40, 70, 50];
const loopRows = (upto: number) => vals.slice(0, upto).map((v, i) => ({ id: "r" + i, cells: [i + 1, v, vals.slice(0, i + 1).reduce((a, b) => a + b, 0)], state: i === upto - 1 ? ("new" as const) : undefined }));
export const loopSteps: AnimStep[] = [
  { caption: "for a in amounts: the loop takes the first value, 120, and runs the indented line: total = 0 + 120.", tables: [{ title: "each pass of the loop", columns: ["pass", "a", "total after"], rows: loopRows(1) }] },
  { caption: "Next pass: a becomes 80, and total becomes 120 + 80 = 200.", tables: [{ title: "each pass of the loop", columns: ["pass", "a", "total after"], rows: loopRows(2) }] },
  { caption: "The same two lines run again for every value…", tables: [{ title: "each pass of the loop", columns: ["pass", "a", "total after"], rows: loopRows(5) }] },
  { caption: "…until the list runs out. After 8 passes, total is 670, and the line after the loop prints it.", tables: [{ title: "each pass of the loop", columns: ["pass", "a", "total after"], rows: loopRows(8) }] },
];

// ---------- Functions ----------
export const functionSteps: AnimStep[] = [
  { caption: "def with_tip(amount, percent=10) defines a recipe. Nothing runs yet; Python just remembers it.", tables: [{ title: "the recipe", columns: ["input", "default"], rows: [{ id: "a", cells: ["amount", "(required)"] }, { id: "p", cells: ["percent", 10] }] }] },
  { caption: "with_tip(100) calls it: amount is 100, percent uses its default 10. It returns 100 + 10 = 110.0.", tables: [{ title: "calls", columns: ["call", "amount", "percent", "returns"], rows: [{ id: "c1", cells: ["with_tip(100)", 100, 10, "110.0"], state: "new" }] }] },
  { caption: "Call it again with other inputs. Same recipe, different results. That's the point of a function.", tables: [{ title: "calls", columns: ["call", "amount", "percent", "returns"], rows: [
    { id: "c1", cells: ["with_tip(100)", 100, 10, "110.0"] },
    { id: "c2", cells: ["with_tip(100, percent=20)", 100, 20, "120.0"], state: "new" },
    { id: "c3", cells: ["with_tip(80)", 80, 10, "88.0"], state: "new" },
  ] }] },
];

// ---------- Reading CSV & JSON ----------
const csvLines = ["order_id,city,product,amount", "1,New York,Coffee,120", "2,London,Tea,80", "3,Tokyo,Coffee,60"];
export const fileSteps: AnimStep[] = [
  { caption: "A CSV file is plain text: one line per row, commas between the values. The first line holds the column names.", tables: [{ title: "/data/orders.csv (first lines)", columns: ["line of text"], rows: csvLines.map((l, i) => ({ id: "f" + i, cells: [l], state: i === 0 ? ("hit" as const) : undefined })) }] },
  { caption: "csv.DictReader splits each line at the commas and pairs every value with its column name.", tables: [{ title: "rows as dictionaries", columns: ["order_id", "city", "product", "amount"], rows: csvLines.slice(1).map((l, i) => ({ id: "d" + i, cells: l.split(","), state: "new" as const })) }] },
  { caption: "Careful: everything read from a CSV is text. '120' must become 120 with int() before you can add it up.", tables: [{ title: "rows as dictionaries", columns: ["order_id", "city", "product", "amount"], rows: csvLines.slice(1).map((l, i) => ({ id: "d" + i, cells: l.split(",").map((v, k) => (k === 3 ? `'${v}'` : v)) })), hotCols: [3] }] },
];

// ---------- Handling errors ----------
const evals = [["\"120\"", "120", "added", 120], ["\"80\"", "80", "added", 200], ["\"n/a\"", "ValueError", "caught → skipped", 200], ["\"60\"", "60", "added", 260]] as const;
export const errorSteps: AnimStep[] = [
  { caption: "Without try, int(\"n/a\") stops the whole program with a ValueError. Real data is messy, so this happens a lot.", tables: [{ title: "without try / except", columns: ["value", "int(value)", "result"], rows: evals.slice(0, 3).map((e, i) => ({ id: "w" + i, cells: [e[0], e[1], i === 2 ? "program crashes" : "added"], state: i === 2 ? ("out" as const) : undefined })) }] },
  { caption: "With try / except ValueError, the error is caught: Python runs the except block instead, and the loop carries on.", tables: [{ title: "with try / except", columns: ["value", "int(value)", "what happens", "total"], rows: evals.map((e, i) => ({ id: "t" + i, cells: [e[0], e[1], e[2], e[3]], state: i === 2 ? ("hit" as const) : undefined })) }] },
];

// ---------- Modules & packages ----------
export const moduleSteps: AnimStep[] = [
  { caption: "Python comes with a big standard library: ready-made modules you switch on with import.", tables: [{ title: "standard library (built in)", columns: ["module", "gives you"], rows: [["math", "sqrt, ceil, floor, pi"], ["statistics", "mean, median, stdev"], ["datetime", "dates, times, gaps"], ["csv / json", "read and write files"], ["random", "random numbers"]].map(([m, g]) => ({ id: m, cells: [m, g] })) }] },
  { caption: "Packages are extra modules made by others, installed with pip. The data world runs on these.", tables: [{ title: "packages (installed with pip)", columns: ["package", "used for"], rows: [["pandas", "tables (DataFrames)"], ["numpy", "fast math on arrays"], ["matplotlib", "charts"], ["scikit-learn", "machine learning"], ["requests", "calling web APIs"]].map(([m, g]) => ({ id: m, cells: [m, g], state: "new" as const })) }] },
];

// ---------- Calling APIs ----------
export const apiSteps: AnimStep[] = [
  { caption: "Your program sends a request to a web address (URL), often with parameters like the city.", tables: [{ title: "request", columns: ["part", "value"], rows: [["method", "GET"], ["URL", "https://api.example.com/forecast"], ["parameters", "city=London, days=3"]].map(([k, v]) => ({ id: k, cells: [k, v], state: "new" as const })) }] },
  { caption: "The server answers with a status code (200 means OK) and a body, usually JSON.", tables: [{ title: "response", columns: ["part", "value"], rows: [["status", "200 OK"], ["body", '{"city": "London", "daily": [...]}']].map(([k, v]) => ({ id: k, cells: [k, v], state: "new" as const })) }] },
  { caption: "json turns the body into dictionaries and lists, and you use it like any other Python data.", tables: [{ title: "data[\"daily\"]", columns: ["date", "max_c", "rain_mm"], rows: [["2026-11-27", 11, 2.5], ["2026-11-28", 9, 0], ["2026-11-29", 12, 6.1]].map((r) => ({ id: String(r[0]), cells: r, state: "new" as const })) }] },
];

// ---------- Classes ----------
export const classSteps: AnimStep[] = [
  { caption: "class Shop is a blueprint: every shop will have a city, cups_per_day, and a weekly_cups() method.", tables: [{ title: "blueprint: Shop", columns: ["part", "kind"], rows: [["city", "data"], ["cups_per_day", "data"], ["weekly_cups()", "method"]].map(([k, v]) => ({ id: k, cells: [k, v] })) }] },
  { caption: "Shop(\"London\", 50) and Shop(\"Tokyo\", 45) build two separate objects from the same blueprint.", tables: [{ title: "objects", columns: ["object", "city", "cups_per_day"], rows: [{ id: "l", cells: ["london", "London", 50], state: "new" }, { id: "t", cells: ["tokyo", "Tokyo", 45], state: "new" }] }] },
  { caption: "Calling the method uses each object's own data: 50 × 7 = 350 and 45 × 7 = 315.", tables: [{ title: "objects", columns: ["object", "city", "cups_per_day", "weekly_cups()"], rows: [{ id: "l", cells: ["london", "London", 50, 350], state: "hit" }, { id: "t", cells: ["tokyo", "Tokyo", 45, 315], state: "hit" }] }] },
];
