/**
 * Runs every pandas/NumPy example with real Python (the .venv-py made by `npm run setup:py`, which
 * has the same pandas/NumPy versions as Pyodide) and writes the outputs to src/data/pandas-outputs.json.
 * Usage: npm run gen:outputs        (tests then check the saved outputs still match)
 */
import { writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { runNative } from "./native-python.mts";

const root = join(import.meta.dirname, "..");
const target = join(root, "src", "data", "pandas-outputs.json");
if (!existsSync(target)) writeFileSync(target, "{}\n");
const { SOURCES } = await import("../src/data/pandas.ts");

const outputs: Record<string, string> = {};
for (const [id, t] of Object.entries(SOURCES) as [string, { main: string; patterns: { code: string }[]; challenge: { solution: string } }][]) {
  outputs[`${id}.main`] = runNative(t.main);
  t.patterns.forEach((p, i) => (outputs[`${id}.p${i}`] = runNative(p.code)));
  outputs[`${id}.challenge`] = runNative(t.challenge.solution);
}
writeFileSync(target, JSON.stringify(outputs, null, 2) + "\n");
console.log(`Saved ${Object.keys(outputs).length} outputs to src/data/pandas-outputs.json`);
