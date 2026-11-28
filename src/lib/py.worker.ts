/// <reference lib="webworker" />
/**
 * Runs Python (Pyodide) in a background thread so a slow or endless program never freezes the page.
 * The runtime is served by this site from /pyodide/; extra packages (like pandas) come from the
 * official Pyodide CDN, only when a program imports them.
 */
import { FILES } from "../data/files";

declare const self: DedicatedWorkerGlobalScope;
type Py = {
  runPythonAsync: (code: string, opts?: { globals?: unknown }) => Promise<unknown>;
  loadPackagesFromImports: (code: string) => Promise<void>;
  setStdout: (o: { batched: (s: string) => void }) => void;
  setStderr: (o: { batched: (s: string) => void }) => void;
  setStdin: (o: { stdin: () => string | null }) => void;
  globals: { get: (k: string) => (...a: unknown[]) => { destroy?: () => void } };
  FS: { writeFile: (p: string, d: string) => void; mkdirTree: (p: string) => void };
  version: string;
};

let py: Promise<Py> | null = null;
let out: string[] = [];

function boot(): Promise<Py> {
  py ??= (async () => {
    const base = new URL("/pyodide/", self.location.origin).href;
    const { loadPyodide } = await import(/* @vite-ignore */ base + "pyodide.mjs");
    const meta = await fetch(base + "package.json").then((r) => r.json()).catch(() => ({ version: "" }));
    const p: Py = await loadPyodide({
      indexURL: base,
      packageBaseUrl: meta.version ? `https://cdn.jsdelivr.net/pyodide/v${meta.version}/full/` : undefined,
    });
    p.setStdout({ batched: (s) => out.push(s) });
    p.setStderr({ batched: (s) => out.push(s) });
    p.setStdin({ stdin: () => { throw new Error("input() isn't available here. Put the value straight in the code instead."); } });
    p.FS.mkdirTree("/data");
    for (const [path, text] of Object.entries(FILES)) p.FS.writeFile(path, text);
    return p;
  })();
  return py;
}

self.onmessage = async (e: MessageEvent<{ id: number; code: string } | { id: number; warm: true }>) => {
  const { id } = e.data;
  try {
    const p = await boot();
    if ("warm" in e.data) { self.postMessage({ id, ready: true }); return; }
    out = [];
    await p.loadPackagesFromImports(e.data.code);
    // A fresh namespace per run, so old variables never leak between runs.
    const ns = p.globals.get("dict")();
    try {
      await p.runPythonAsync(e.data.code, { globals: ns });
    } finally {
      ns.destroy?.();
    }
    self.postMessage({ id, stdout: out.join("\n") });
  } catch (err) {
    self.postMessage({ id, stdout: out.join("\n"), error: String((err as Error)?.message ?? err) });
  }
};
