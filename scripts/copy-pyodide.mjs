// Copies the Pyodide runtime (Python compiled to WebAssembly) into public/pyodide so the site
// serves it itself. Runs automatically before `dev` and `build`.
//
// It also tries to download the extra packages lessons use (NumPy, pandas, matplotlib, SciPy and their dependencies)
// from the official Pyodide CDN, so the live site can serve them too. If that download isn't
// possible (no network), the site falls back to loading those packages from the CDN at run time.
import { cpSync, mkdirSync, existsSync, statSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const src = join(root, "node_modules", "pyodide");
const dest = join(root, "public", "pyodide");
const files = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json", "package.json"];

mkdirSync(dest, { recursive: true });
for (const f of files) {
  const from = join(src, f), to = join(dest, f);
  if (!existsSync(to) || statSync(to).mtimeMs < statSync(from).mtimeMs) cpSync(from, to);
}
console.log(`Pyodide runtime ready in public/pyodide (${files.length} files)`);

// ---- Optional: self-host the packages lessons import ----
const WANTED = ["numpy", "pandas", "matplotlib", "scipy", "scikit-learn", "micropip"];
const lock = JSON.parse(readFileSync(join(src, "pyodide-lock.json"), "utf8"));
const version = JSON.parse(readFileSync(join(src, "package.json"), "utf8")).version;
const cdn = `https://cdn.jsdelivr.net/pyodide/v${version}/full/`;
const needed = new Set();
const add = (name) => {
  const p = lock.packages[name];
  if (!p || needed.has(name)) return;
  needed.add(name);
  (p.depends ?? []).forEach(add);
};
WANTED.forEach(add);

const manifest = join(dest, "local-packages.json");
const have = [];
for (const name of needed) {
  const file = lock.packages[name].file_name;
  const to = join(dest, file);
  if (existsSync(to)) { have.push(name); continue; }
  try {
    const res = await fetch(cdn + file, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    writeFileSync(to, Buffer.from(await res.arrayBuffer()));
    have.push(name);
  } catch (e) {
    console.log(`  (couldn't download ${name}: ${e.message}; the site will load it from the Pyodide CDN instead)`);
  }
}
const allLocal = have.length === needed.size;

// seaborn isn't in Pyodide's set; it's pure Python, so serve its wheel from PyPI ourselves.
const SEABORN = "seaborn-0.13.2-py3-none-any.whl";
let seabornWheel = existsSync(join(dest, SEABORN)) ? SEABORN : null;
if (!seabornWheel) {
  try {
    const meta = await (await fetch("https://pypi.org/pypi/seaborn/0.13.2/json", { signal: AbortSignal.timeout(30_000) })).json();
    const url = meta.urls.find((u) => u.filename === SEABORN).url;
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    writeFileSync(join(dest, SEABORN), Buffer.from(await res.arrayBuffer()));
    seabornWheel = SEABORN;
  } catch (e) {
    console.log(`  (couldn't download seaborn: ${e.message}; the site will install it from PyPI instead)`);
  }
}
writeFileSync(manifest, JSON.stringify({ allLocal, packages: have, cdn, seabornWheel }, null, 2));
console.log(allLocal ? `Self-hosting ${have.length} Python packages (${[...needed].join(", ")})` : `Python packages will load from ${cdn}`);
