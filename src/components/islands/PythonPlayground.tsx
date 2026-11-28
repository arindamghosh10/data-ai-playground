import { useState } from "preact/hooks";
import { isPythonReady, missingPackages, runPython } from "../../lib/python";
import { explainPythonError, type PyError } from "../../lib/pyerrors";
import CodeEditor from "./CodeEditor";
import "./islands.css";

interface Props {
  initial: string;
  hint?: string;
  label?: string;
  /** A challenge: the printed output should equal this text. */
  goal?: { output: string; text: string };
}

/** An editable Python box that runs real Python 3 (Pyodide) in the browser, in a background worker. */
const packagesLabel = (code: string) => {
  const has = (m: string) => new RegExp(`^\\s*(import|from)\\s+${m}\\b`, "m").test(code);
  return has("seaborn") ? "seaborn" : has("matplotlib") ? "matplotlib" : has("pandas") ? "pandas" : "a package this code needs";
};

export default function PythonPlayground({ initial, hint, label = "Python editor", goal }: Props) {
  const [code, setCode] = useState(initial.trim());
  const [out, setOut] = useState<string | null>(null);
  const [err, setErr] = useState<PyError | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [status, setStatus] = useState<"idle" | "starting" | "running">("idle");
  const [downloading, setDownloading] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const [raw, setRaw] = useState("");
  const [images, setImages] = useState<string[]>([]);

  async function run() {
    setStatus(isPythonReady() ? "running" : "starting");
    setDownloading(missingPackages(code));
    setErr(null); setTimedOut(false); setRaw(""); setLoadError(null); setImages([]);
    const r = await runPython(code);
    setDownloading([]);
    if (r.loadError) { setOut(null); setLoadError(r.loadError); setStatus("idle"); return; }
    setOut(r.stdout);
    setImages(r.images ?? []);
    setTimedOut(!!r.timedOut);
    if (r.error) { setErr(explainPythonError(r.error)); setRaw(r.error); }
    setStatus("idle");
  }

  const solved = goal && out !== null && !err && !timedOut && out.trim() === goal.output.trim();
  return (
    <div class="pg">
      <CodeEditor value={code} onChange={setCode} onRun={run} lang="python" label={label} errorLine={err?.line ?? null} />
      <div class="row">
        <button type="button" class="btn" onClick={run} disabled={status !== "idle"}>
          {status === "starting" ? "Starting Python…" : status === "running" ? "Running…" : "▶ Run"}
        </button>
        <button type="button" class="btn ghost" onClick={() => { setCode(initial.trim()); setOut(null); setErr(null); setTimedOut(false); }}>Reset</button>
        {hint && <button type="button" class="btn ghost" aria-expanded={showHint} onClick={() => setShowHint(!showHint)}>Hint</button>}
        <span class="isl-status">Ctrl + Enter runs · Tab adds 4 spaces</span>
      </div>
      {showHint && hint && <p class="pg-hint">{hint}</p>}
      <div aria-live="polite" class="py-out-wrap">
        {status === "starting" && <p class="isl-status">Starting Python. The first time, this downloads about 6 MB, so it can take a few seconds on a slow connection.</p>}
        {status !== "idle" && downloading.length > 0 && <p class="isl-status">Downloading {downloading.join(" and ")} (first time only, a few MB)…</p>}
        {loadError && status === "idle" && <p class="isl-error"><b>Couldn't download {packagesLabel(code)}.</b> Check your internet connection and press Run again.</p>}
        {images.length > 0 && status === "idle" && images.map((src, i) => (
          <figure class="py-fig"><img src={`data:image/png;base64,${src}`} alt={`Chart ${i + 1} drawn by your code`} /></figure>
        ))}
        {out !== null && status === "idle" && (out || (!err && !timedOut && !images.length)) && (
          <div class="py-out">
            <span class="py-label">Output</span>
            <pre>{out || "(nothing printed: use print(…) to show a value)"}</pre>
          </div>
        )}
        {timedOut && <p class="isl-error"><b>Stopped after 10 seconds.</b> Your program ran too long. Is there a loop that never ends?</p>}
        {err && status === "idle" && (
          <div class="isl-error">
            <p><b>{err.type}{err.line ? ` on line ${err.line}` : ""}:</b> {err.hint}</p>
            <button type="button" class="py-raw-btn" aria-expanded={showRaw} onClick={() => setShowRaw(!showRaw)}>{showRaw ? "Hide" : "Show"} Python's full message</button>
            {showRaw && <pre class="py-raw">{raw}</pre>}
          </div>
        )}
      </div>
      {goal && <p class={`sl-goal${solved ? " done" : ""}`}>{solved ? "✓ Challenge solved: " : "Challenge: "}{goal.text}</p>}
    </div>
  );
}
