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
  loadPackagesFromImports: (code: string, opts?: { messageCallback?: (m: string) => void; errorCallback?: (m: string) => void }) => Promise<unknown>;
  loadedPackages: Record<string, unknown>;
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
    // Packages (pandas, numpy…) are served by this site when the build could download them;
    // otherwise they come from the official Pyodide CDN.
    const local = await fetch(base + "local-packages.json").then((r) => r.json()).catch(() => null);
    const meta = await fetch(base + "package.json").then((r) => r.json()).catch(() => ({ version: "" }));
    const cdn = local?.cdn ?? (meta.version ? `https://cdn.jsdelivr.net/pyodide/v${meta.version}/full/` : undefined);
    const p: Py = await loadPyodide({
      indexURL: base,
      packageBaseUrl: local?.allLocal ? base : cdn,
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

type Msg = { id: number; code: string } | { id: number; warm: true } | { id: number; load: string };
self.onmessage = async (e: MessageEvent<Msg>) => {
  const { id } = e.data;
  try {
    const p = await boot();
    if ("warm" in e.data) { self.postMessage({ id, ready: true }); return; }
    if ("load" in e.data) {
      // Download any packages the code imports, before the program's time limit starts.
      // Pyodide reports download problems as messages rather than errors, so collect them
      // (keeping them out of the learner's output) and then check what actually loaded.
      const problems: string[] = [];
      try {
        await p.loadPackagesFromImports(e.data.load, { messageCallback: () => {}, errorCallback: (m) => problems.push(m) });
      } catch (err) {
        problems.push(String((err as Error)?.message ?? err));
      }
      const wanted = (e.data as { packages?: string[] }).packages ?? [];
      const missing = wanted.filter((name) => !(name in p.loadedPackages));
      if (missing.length || (problems.length && !wanted.length)) self.postMessage({ id, loadError: problems.join("\n") || `couldn't load ${missing.join(", ")}` });
      else self.postMessage({ id, loaded: true });
      return;
    }
    out = [];
    await p.loadPackagesFromImports(e.data.code, { messageCallback: () => {}, errorCallback: () => {} }); // no-op when already loaded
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
