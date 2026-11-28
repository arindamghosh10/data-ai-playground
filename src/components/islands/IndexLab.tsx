import { useState } from "preact/hooks";
import { loadEngine } from "../../lib/sql";
import { EVENTS_SETUP } from "../../data/sql2";
import type { Database } from "sql.js";
import "./islands.css";

interface Run { plan: string; ms: number }

/** Times the same lookup on 100,000 rows with and without an index, in the learner's own browser. */
export default function IndexLab() {
  const [db, setDb] = useState<Database | null>(null);
  const [status, setStatus] = useState<"idle" | "building" | "timing">("idle");
  const [without, setWithout] = useState<Run | null>(null);
  const [withIdx, setWithIdx] = useState<Run | null>(null);

  const time = (d: Database): Run => {
    const plan = String(d.exec("EXPLAIN QUERY PLAN SELECT * FROM events WHERE user_id = 42")[0].values[0][3]);
    const n = 30;
    const t = performance.now();
    for (let i = 0; i < n; i++) d.exec(`SELECT COUNT(*) FROM events WHERE user_id = ${i * 7}`);
    return { plan, ms: (performance.now() - t) / n };
  };

  async function run() {
    setStatus("building");
    const SQL = await loadEngine();
    db?.close();
    const d = new SQL.Database();
    d.run(EVENTS_SETUP);
    setDb(d);
    setStatus("timing");
    await new Promise((r) => setTimeout(r, 30));
    setWithout(time(d));
    d.run("CREATE INDEX idx_user ON events(user_id)");
    setWithIdx(time(d));
    setStatus("idle");
  }

  const fmt = (ms: number) => (ms < 0.1 ? `${(ms * 1000).toFixed(0)} microseconds` : `${ms.toFixed(1)} ms`);
  const speedup = without && withIdx && withIdx.ms > 0 ? Math.round(without.ms / withIdx.ms) : null;
  return (
    <div class="pg">
      <p>The table <code>events</code> has <b>100,000 rows</b>. We'll look up one user's events many times, first without an index, then with one, and time it on your device.</p>
      <div class="row">
        <button type="button" class="btn" onClick={run} disabled={status !== "idle"}>
          {status === "building" ? "Building 100,000 rows…" : status === "timing" ? "Timing…" : without ? "↺ Run again" : "▶ Run the experiment"}
        </button>
      </div>
      <div aria-live="polite" class="ix-grid">
        {without && (
          <div class="ix-card">
            <span class="py-label">Without an index</span>
            <b class="ix-ms">{fmt(without.ms)}</b>
            <span class="isl-status">per lookup</span>
            <code class="ix-plan">{without.plan}</code>
          </div>
        )}
        {withIdx && (
          <div class="ix-card good">
            <span class="py-label">With an index</span>
            <b class="ix-ms">{fmt(withIdx.ms)}</b>
            <span class="isl-status">per lookup</span>
            <code class="ix-plan">{withIdx.plan}</code>
          </div>
        )}
      </div>
      {speedup !== null && <p class="sl-goal done">On your device, the index made this lookup about <b>{speedup.toLocaleString("en-US")}×</b> faster. SCAN reads every row; SEARCH jumps straight to the matching ones.</p>}
    </div>
  );
}
