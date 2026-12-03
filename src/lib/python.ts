/**
 * Main-thread side of in-browser Python. Starts the worker on first use, runs code with a time
 * limit, and restarts the worker if a program runs too long (for example an endless loop).
 */
export interface RunResult {
  stdout: string;
  error?: string;
  timedOut?: boolean;
  /** A package (like pandas) couldn't be downloaded. */
  loadError?: string;
  /** Charts the program drew with matplotlib/seaborn, as base64 PNGs. */
  images?: string[];
}

/** Packages the lessons use that need a download the first time. */
const HEAVY = [["pandas", "pandas"], ["numpy", "NumPy"], ["matplotlib", "matplotlib"], ["seaborn", "seaborn"], ["scipy", "SciPy"], ["sklearn", "scikit-learn"]] as const;
const importsOf = (code: string) => HEAVY.filter(([mod]) => new RegExp(`^\\s*(import|from)\\s+${mod}\\b`, "m").test(code));
/** Display names of heavy packages the code imports (for messages). */
export const packagesIn = (code: string): string[] => importsOf(code).map(([, name]) => name);
/** Pyodide package names the code imports (pandas needs numpy too; seaborn needs pandas and matplotlib; SciPy needs NumPy). */
const NEEDS: Record<string, string[]> = { pandas: ["pandas", "numpy"], numpy: ["numpy"], matplotlib: ["matplotlib"], seaborn: ["pandas", "numpy", "matplotlib"], scipy: ["scipy", "numpy"], sklearn: ["scikit-learn", "scipy", "numpy"] };
const pyodidePackages = (code: string): string[] => [...new Set(importsOf(code).flatMap(([mod]) => NEEDS[mod]))];

let worker: Worker | null = null;
let ready = false;
let nextId = 1;
const pending = new Map<number, (r: RunResult & { ready?: boolean; loaded?: boolean }) => void>();
const downloaded = new Set<string>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./py.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e) => {
      const cb = pending.get(e.data.id);
      if (!cb) return;
      pending.delete(e.data.id);
      if (e.data.ready) ready = true;
      cb(e.data);
    };
  }
  return worker;
}

function send(msg: object, timeoutMs: number): Promise<RunResult & { ready?: boolean; loaded?: boolean }> {
  const id = nextId++;
  const w = getWorker();
  return new Promise((resolve) => {
    const t = setTimeout(() => {
      pending.delete(id);
      w.terminate();
      worker = null;
      ready = false;
      downloaded.clear();
      resolve({ stdout: "", timedOut: true });
    }, timeoutMs);
    pending.set(id, (r) => { clearTimeout(t); resolve(r); });
    w.postMessage({ id, ...msg });
  });
}

export const isPythonReady = () => ready;

/** Download and start Python (first time only). */
export async function warmPython(): Promise<boolean> {
  if (ready) return true;
  const r = await send({ warm: true }, 120_000);
  return !r.timedOut;
}

/** Packages this code needs that haven't been downloaded in this visit yet. */
export const missingPackages = (code: string) => packagesIn(code).filter((p) => !downloaded.has(p));

/** Run code. Package downloads happen first; the program itself then gets 10 seconds. */
export async function runPython(code: string, limitMs = 10_000): Promise<RunResult> {
  if (!ready && !(await warmPython())) return { stdout: "", error: "Python took too long to start. Check your connection and try again." };
  const need = missingPackages(code);
  if (need.length) {
    const r = await send({ load: code, packages: pyodidePackages(code), seaborn: need.includes("seaborn") }, 180_000);
    if (r.timedOut || r.loadError) return { stdout: "", loadError: r.loadError ?? "the download took too long" };
    need.forEach((p) => downloaded.add(p));
  }
  return send({ code }, limitMs);
}
