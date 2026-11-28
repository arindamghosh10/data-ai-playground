import { useEffect, useState } from "preact/hooks";
import { highlight } from "../../lib/highlight";
import { friendlyError, runQuery, type QueryResult } from "../../lib/sql";
import ResultTable from "./ResultTable";
import "./islands.css";

interface Pattern { name: string; why: string; query: string }

/** Tabs of example queries. Each one runs for real and shows its result. */
export default function SqlPatterns({ setup, patterns }: { setup: string; patterns: Pattern[] }) {
  const [i, setI] = useState(0);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setResult(null);
    setError(null);
    runQuery(setup, patterns[i].query)
      .then((r) => live && setResult(r))
      .catch((e) => live && setError(friendlyError(String(e?.message ?? e))));
    return () => { live = false; };
  }, [i]);

  const p = patterns[i];
  return (
    <div class="pg">
      <div class="isl-tabs" role="tablist" aria-label="Pattern">
        {patterns.map((x, k) => (
          <button type="button" role="tab" class="isl-tab" aria-selected={k === i} onClick={() => setI(k)}>{x.name}</button>
        ))}
      </div>
      <p><b>{p.why}</b></p>
      <pre class="code"><code style="background:none;padding:0;font-size:inherit;color:inherit" dangerouslySetInnerHTML={{ __html: highlight(p.query.trim(), "sql") }} /></pre>
      <div aria-live="polite">
        {!result && !error && <p class="isl-status">Running…</p>}
        {error && <p class="isl-error"><b>Error:</b> {error}</p>}
        {result && <ResultTable result={result} />}
      </div>
    </div>
  );
}
