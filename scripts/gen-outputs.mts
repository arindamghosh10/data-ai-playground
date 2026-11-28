/**
 * Runs every pandas/NumPy example with real Python (the .venv-py made by `npm run setup:py`, which
 * has the same pandas/NumPy versions as Pyodide) and writes the outputs to src/data/pandas-outputs.json.
 * Usage: npm run gen:outputs        (tests then check the saved outputs still match)
 */
import { writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { runNative, runNativeCharts } from "./native-python.mts";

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

// ---- Charts track: printed output + chart images ----
const chartsTarget = join(root, "src", "data", "charts-outputs.json");
if (!existsSync(chartsTarget)) writeFileSync(chartsTarget, "{}\n");
const imgDir = join(root, "public", "lesson-charts");
mkdirSync(imgDir, { recursive: true });
const { CHART_SOURCES } = await import("../src/data/charts.ts");
const charts: Record<string, { text: string; images: string[] }> = {};
const save = (id: string, code: string) => {
  const r = runNativeCharts(code);
  const files = r.images.map((b64, i) => {
    const name = `${id}${r.images.length > 1 ? "-" + (i + 1) : ""}.png`;
    writeFileSync(join(imgDir, name), Buffer.from(b64, "base64"));
    return `/lesson-charts/${name}`;
  });
  charts[id] = { text: r.text, images: files };
};
for (const [id, t] of Object.entries(CHART_SOURCES) as [string, { main?: string; patterns: { code: string }[]; challenge?: { solution: string } }][]) {
  if (t.main) save(`${id}.main`, t.main);
  t.patterns.forEach((p, i) => save(`${id}.p${i}`, p.code));
  if (t.challenge) save(`${id}.challenge`, t.challenge.solution);
}
writeFileSync(chartsTarget, JSON.stringify(charts, null, 2) + "\n");
console.log(`Saved ${Object.keys(charts).length} chart outputs and their images to public/lesson-charts/`);
