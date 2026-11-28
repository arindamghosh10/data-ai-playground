/**
 * Main-thread side of in-browser Python. Starts the worker on first use, runs code with a time
 * limit, and restarts the worker if a program runs too long (for example an endless loop).
 */
export interface RunResult {
  stdout: string;
  error?: string;
  timedOut?: boolean;
}

let worker: Worker | null = null;
let ready = false;
let nextId = 1;
const pending = new Map<number, (r: RunResult & { ready?: boolean }) => void>();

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

function send(msg: object, timeoutMs: number): Promise<RunResult & { ready?: boolean }> {
  const id = nextId++;
  const w = getWorker();
  return new Promise((resolve) => {
    const t = setTimeout(() => {
      pending.delete(id);
      w.terminate();
      worker = null;
      ready = false;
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

/** Run code. Programs get 10 seconds once Python has started. */
export async function runPython(code: string, limitMs = 10_000): Promise<RunResult> {
  if (!ready && !(await warmPython())) return { stdout: "", error: "Python took too long to start. Check your connection and try again." };
  return send({ code }, limitMs);
}
