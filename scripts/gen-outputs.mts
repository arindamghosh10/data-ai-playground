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

if (!process.env.ONLY) {
const outputs: Record<string, string> = {};
for (const [id, t] of Object.entries(SOURCES) as [string, { main: string; patterns: { code: string }[]; challenge: { solution: string } }][]) {
  outputs[`${id}.main`] = runNative(t.main);
  t.patterns.forEach((p, i) => (outputs[`${id}.p${i}`] = runNative(p.code)));
  outputs[`${id}.challenge`] = runNative(t.challenge.solution);
}
writeFileSync(target, JSON.stringify(outputs, null, 2) + "\n");
console.log(`Saved ${Object.keys(outputs).length} outputs to src/data/pandas-outputs.json`);
}

// ---- Charts and Statistics tracks: printed output + chart images ----
for (const f of ["charts-outputs.json", "stats-outputs.json", "math-outputs.json", "ml-outputs.json", "dl-outputs.json", "llm-outputs.json", "agents-outputs.json"]) if (!existsSync(join(root, "src", "data", f))) writeFileSync(join(root, "src", "data", f), "{}\n");
const imgDir = join(root, "public", "lesson-charts");
mkdirSync(imgDir, { recursive: true });
type Gen = Record<string, { text: string; images: string[] }>;
/** ONLY=dl-outputs.json npm run gen:outputs regenerates just one track's file (the others stay as they are). */
const only = process.env.ONLY;
const genAll = async (sources: Record<string, { main?: string; patterns: { code: string }[]; challenge?: { solution: string } }>, file: string) => {
  if (only && only !== file) return;
  const target = join(root, "src", "data", file);
  const res: Gen = {};
  const save = (id: string, code: string) => {
    const r = runNativeCharts(code);
    const files = r.images.map((b64, i) => {
      const name = `${id}${r.images.length > 1 ? "-" + (i + 1) : ""}.png`;
      writeFileSync(join(imgDir, name), Buffer.from(b64, "base64"));
      return `/lesson-charts/${name}`;
    });
    res[id] = { text: r.text, images: files };
  };
  for (const [id, t] of Object.entries(sources)) {
    if (t.main) save(`${id}.main`, t.main);
    t.patterns.forEach((p, i) => save(`${id}.p${i}`, p.code));
    if (t.challenge) save(`${id}.challenge`, t.challenge.solution);
  }
  writeFileSync(target, JSON.stringify(res, null, 2) + "\n");
  console.log(`Saved ${Object.keys(res).length} outputs to src/data/${file} (charts in public/lesson-charts/)`);
};
await genAll((await import("../src/data/charts.ts")).CHART_SOURCES, "charts-outputs.json");
await genAll((await import("../src/data/statistics.ts")).STATS_SOURCES, "stats-outputs.json");
await genAll((await import("../src/data/mathml.ts")).MATH_SOURCES, "math-outputs.json");
await genAll((await import("../src/data/ml.ts")).ML_SOURCES, "ml-outputs.json");
await genAll((await import("../src/data/dl.ts")).DL_SOURCES, "dl-outputs.json");
await genAll((await import("../src/data/llm.ts")).LLM_SOURCES, "llm-outputs.json");
await genAll((await import("../src/data/agents.ts")).AGENT_SOURCES, "agents-outputs.json");
