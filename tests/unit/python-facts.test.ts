/**
 * Runs every Python example from the Python lessons with real Python (Pyodide, the same runtime the
 * site uses) and checks the output matches what the lesson shows. Also checks the error explainer.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { loadPyodide, type PyodideAPI } from "pyodide";
import * as P from "../../src/data/python";
import { ALL_TOPICS } from "../../src/data/python2";
import { explainPythonError } from "../../src/lib/pyerrors";
import { FILES } from "../../src/data/files";

let py: PyodideAPI;
let out: string[] = [];
beforeAll(async () => {
  py = await loadPyodide();
  py.setStdout({ batched: (s) => out.push(s) });
  py.FS.mkdirTree("/data");
  for (const [path, text] of Object.entries(FILES)) py.FS.writeFile(path, text);
}, 60_000);

async function run(code: string): Promise<string> {
  out = [];
  await py.runPythonAsync(code, { globals: py.globals.get("dict")() });
  return out.join("\n");
}
async function error(code: string): Promise<string> {
  try { await run(code); } catch (e) { return (e as Error).message; }
  return "no error";
}

describe("Python lesson snippets print what the lessons say", () => {
  const all: [string, P.Snippet][] = [
    ["hello", P.hello], ["calculator", P.calculator], ["variables", P.variables], ["float surprise", P.floatSurprise], ["strings", P.strings],
    ...P.varPatterns.map((p) => [`variables: ${p.name}`, p.s] as [string, P.Snippet]),
    ...P.strPatterns.map((p) => [`strings: ${p.name}`, p.s] as [string, P.Snippet]),
  ];
  it.each(all)("%s", async (_, s) => expect(await run(s.code)).toBe(s.output));
  it.each([
    ["setup", P.setupChallenge], ["variables", P.varChallenge], ["strings", P.strChallenge],
  ])("challenge %s has the stated answer", async (_, c) => expect(await run(c.solution)).toBe(c.output));
  it.each([
    ["print(10 / 4)", "2.5"],
    ['print("10 / 4")', "10 / 4"],
    ["print(2 + 3 * 4)", "14"],
    ['print(int("7") + 3)', "10"],
    ["a = 5\nb = a\na = 10\nprint(b)", "5"],
    ["print(type(3.0).__name__)", "float"],
    ["print(7 // 2, 7 % 2, 7 / 2)", "3 1 3.5"],
    ["print(0.1 + 0.2 == 0.3)", "False"],
    ["import math\nprint(math.isclose(0.1 + 0.2, 0.3))", "True"],
    ['print(int("100") + 50, "100" + str(50))', "150 10050"],
    ['print("Coffee"[1], "2026-11-27"[5:7])', "o 11"],
    ['city = "tokyo"\ncity.upper()\nprint(city)', "tokyo"],
    ['print("data"[::-1])', "atad"],
    ['w = "Level".lower()\nprint(w == w[::-1])', "True"],
    ['print("London " == "London")', "False"],
    ['print(f"{1234567:,.0f}")', "1,234,567"],
    ['category, color, size = "SHOE-RED-42".split("-")\nprint(category, color, size)', "SHOE RED 42"],
  ])("quiz/interview claim: %s", async (code, want) => expect(await run(code)).toBe(want));
  it.each([
    ['print("London" == "london")', "False"],
    ['print(list(dict.fromkeys(["Tokyo", "London", "Tokyo"])))', "['Tokyo', 'London']"],
    ["def with_tip(amount, percent=10):\n    return amount + amount * percent / 100\nprint(with_tip(50))", "55.0"],
    ["def add(item, items=[]):\n    items.append(item)\n    return items\nadd(1)\nprint(add(2))", "[1, 2]"],
    ['from collections import Counter\nprint(Counter(["a", "b", "a"]).most_common(1))', "[('a', 2)]"],
    ["import statistics\nprint(statistics.median([42, 38, 51]))", "42"],
    ["for n in [3, 5, 15, 7]:\n    if n % 15 == 0:\n        print('FizzBuzz')\n    elif n % 3 == 0:\n        print('Fizz')\n    elif n % 5 == 0:\n        print('Buzz')\n    else:\n        print(n)", "Fizz\nBuzz\nFizzBuzz\n7"],
  ])("later-topic claim: %s", async (code, want) => expect(await run(code)).toBe(want));
  it("orders.csv is readable from Python", async () => {
    expect(await run('print(open("/data/orders.csv").read().splitlines()[1])')).toBe("1,New York,Coffee,120");
  });
});

describe("Python track topics (lists … classes)", () => {
  for (const [name, t] of Object.entries(ALL_TOPICS)) {
    it(`${name}: main example`, async () => expect(await run(t.main.code)).toBe(t.main.output));
    it(`${name}: one explanation per line`, () => expect(t.whys).toHaveLength(t.main.code.split("\n").length));
    it.each(t.patterns.map((p) => [p.name, p.s] as [string, P.Snippet]))(`${name} pattern: %s`, async (_, sn) => expect(await run(sn.code)).toBe(sn.output));
    it(`${name}: challenge answer`, async () => expect(await run(t.challenge.solution)).toBe(t.challenge.output));
    it.each(t.claims)(`${name} claim: %s`, async (code, want) => expect(await run(code)).toBe(want));
  }
});

describe("error explainer, on real Python tracebacks", () => {
  it("NameError with line number", async () => {
    const e = explainPythonError(await error("a = 1\nprint(b)"));
    expect(e).toMatchObject({ type: "NameError", line: 2 });
    expect(e.hint).toContain('"b"');
  });
  it("unclosed bracket", async () => {
    const e = explainPythonError(await error('print("hi"'));
    expect(e.type).toBe("SyntaxError");
    expect(e.hint).toContain("never closed");
  });
  it("missing indentation", async () => {
    const e = explainPythonError(await error("if True:\nprint(1)"));
    expect(e).toMatchObject({ type: "IndentationError", line: 2 });
    expect(e.hint).toContain("4 spaces");
  });
  it("text + number", async () => {
    const e = explainPythonError(await error('total = 5\nprint("Total: " + total)'));
    expect(e.type).toBe("TypeError");
    expect(e.hint).toContain("f-string");
    expect(e.hint).toContain("with an int");
  });
  it("index out of range and int() of text", async () => {
    expect(explainPythonError(await error('print("abc"[5])')).hint).toContain("starts at 0");
    expect(explainPythonError(await error('int("12.5")')).type).toBe("ValueError");
  });
});
