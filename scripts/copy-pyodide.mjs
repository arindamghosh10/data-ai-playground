// Copies the Pyodide runtime (Python compiled to WebAssembly) into public/pyodide so the site
// serves it itself. Runs automatically before `dev` and `build`. Extra packages (like pandas)
// are fetched from the official Pyodide CDN only when a lesson imports them.
import { cpSync, mkdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

const src = join(import.meta.dirname, "..", "node_modules", "pyodide");
const dest = join(import.meta.dirname, "..", "public", "pyodide");
const files = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json", "package.json"];

mkdirSync(dest, { recursive: true });
for (const f of files) {
  const from = join(src, f), to = join(dest, f);
  if (!existsSync(to) || statSync(to).mtimeMs < statSync(from).mtimeMs) cpSync(from, to);
}
console.log(`Pyodide runtime ready in public/pyodide (${files.length} files)`);
