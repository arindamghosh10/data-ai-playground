import { useState } from "preact/hooks";
import { friendlyError, runQuery, type QueryResult } from "../../lib/sql";
import CodeEditor from "./CodeEditor";
import ResultTable from "./ResultTable";
import "./islands.css";

interface Props {
  setup: string;
  initial: string;
  hint?: string;
  label?: string;
}

/** An editable SQL box that runs real SQL (SQLite) in the browser. */
export default function SqlPlayground({ setup, initial, hint, label = "SQL editor" }: Props) {
  const [code, setCode] = useState(initial.trim());
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [showHint, setShowHint] = useState(false);

  async function run() {
    setStatus("loading");
    setError(null);
    try {
      setResult(await runQuery(setup, code));
    } catch (e) {
      setResult(null);
      setError(friendlyError(e instanceof Error ? e.message : String(e)));
    }
    setStatus("done");
  }

  return (
    <div class="pg">
      <CodeEditor value={code} onChange={setCode} onRun={run} lang="sql" label={label} />
      <div class="row">
        <button type="button" class="btn" onClick={run} disabled={status === "loading"}>
          {status === "loading" ? "Running…" : "▶ Run"}
        </button>
        <button type="button" class="btn ghost" onClick={() => { setCode(initial.trim()); setResult(null); setError(null); setStatus("idle"); }}>Reset</button>
        {hint && <button type="button" class="btn ghost" aria-expanded={showHint} onClick={() => setShowHint(!showHint)}>Hint</button>}
        <span class="isl-status">Ctrl + Enter also runs it</span>
      </div>
      {showHint && hint && <p class="pg-hint">{hint}</p>}
      <div aria-live="polite">
        {status === "loading" && !result && <p class="isl-status">Starting the SQL engine (first time only)…</p>}
        {error && <p class="isl-error"><b>Error:</b> {error}</p>}
        {result && !error && <ResultTable result={result} />}
      </div>
    </div>
  );
}
