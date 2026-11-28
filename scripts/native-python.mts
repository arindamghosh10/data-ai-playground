/**
 * Runs Python code with the project's .venv-py (same pandas/NumPy versions as Pyodide), with the
 * lesson files available. Lessons refer to /data/…; here that path is mapped to a temp folder.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FILES } from "../src/data/files.ts";

const root = join(import.meta.dirname, "..");
export const PYTHON = join(root, ".venv-py", "bin", "python");
export const hasNativePython = () => existsSync(PYTHON);

let dataDir: string | null = null;
function data(): string {
  if (!dataDir) {
    dataDir = mkdtempSync(join(tmpdir(), "lesson-data-"));
    for (const [path, text] of Object.entries(FILES)) writeFileSync(join(dataDir, path.replace("/data/", "")), text);
  }
  return dataDir;
}

export function runNative(code: string): string {
  if (!hasNativePython()) throw new Error("Missing .venv-py. Run: npm run setup:py");
  const src = code.replaceAll('"/data/', `"${data()}/`);
  return execFileSync(PYTHON, ["-c", src], { encoding: "utf8", env: { ...process.env, PYTHONWARNINGS: "ignore", COLUMNS: "80" } }).replace(/\n$/, "");
}
