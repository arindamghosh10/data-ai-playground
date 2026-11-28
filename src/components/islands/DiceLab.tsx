import { useState } from "preact/hooks";
import "./islands.css";

type Mode = "coin" | "die" | "two";
const OUTCOMES: Record<Mode, { labels: string[]; chance: number[]; name: string }> = {
  coin: { name: "Flip a coin", labels: ["Heads", "Tails"], chance: [1 / 2, 1 / 2] },
  die: { name: "Roll a die", labels: ["1", "2", "3", "4", "5", "6"], chance: Array(6).fill(1 / 6) },
  two: { name: "Roll two dice (total)", labels: ["2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"], chance: [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1].map((n) => n / 36) },
};

function draw(mode: Mode): number {
  if (mode === "coin") return Math.random() < 0.5 ? 0 : 1;
  const d = () => Math.floor(Math.random() * 6);
  return mode === "die" ? d() : d() + d();
}

/** Flip coins or roll dice many times and watch real results approach the expected chances. */
export default function DiceLab({ modes = ["coin", "die", "two"] as Mode[] }: { modes?: Mode[] }) {
  const [mode, setMode] = useState<Mode>(modes[0]);
  const [counts, setCounts] = useState<number[]>(OUTCOMES[modes[0]].labels.map(() => 0));
  const [last, setLast] = useState<number | null>(null);
  const o = OUTCOMES[mode];
  const total = counts.reduce((a, b) => a + b, 0);

  const pick = (m: Mode) => { setMode(m); setCounts(OUTCOMES[m].labels.map(() => 0)); setLast(null); };
  const roll = (n: number) => {
    const c = [...counts];
    let r = 0;
    for (let i = 0; i < n; i++) { r = draw(mode); c[r]++; }
    setCounts(c); setLast(r);
  };
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  const maxShare = Math.max(...o.chance, ...counts.map((c) => (total ? c / total : 0)));

  return (
    <div class="pg">
      {modes.length > 1 && (
        <div class="isl-tabs" role="tablist" aria-label="Experiment">
          {modes.map((m) => <button type="button" role="tab" class="isl-tab" aria-selected={m === mode} onClick={() => pick(m)}>{OUTCOMES[m].name}</button>)}
        </div>
      )}
      <div class="row">
        {[1, 10, 100, 1000].map((n) => <button type="button" class={n === 1 ? "btn small" : "btn ghost small"} onClick={() => roll(n)}>{mode === "coin" ? "Flip" : "Roll"} {n === 1 ? "once" : `${n}×`}</button>)}
        <button type="button" class="btn ghost small" onClick={() => pick(mode)}>Reset</button>
      </div>
      <p aria-live="polite" class="dl-summary">
        {total === 0 ? "Nothing yet. Press a button to start." : <>Total: <b>{total.toLocaleString("en-US")}</b>{last !== null && <> · Last result: <b>{o.labels[last]}</b></>}</>}
      </p>
      <div class="dl-chart" role="table" aria-label="Results compared with expected chances">
        <div class="dl-row dl-head" role="row"><span role="columnheader">Roll</span><span role="columnheader">Results</span><span role="columnheader" class="n">Count</span><span role="columnheader" class="n">Share</span><span role="columnheader" class="n">Expected</span></div>
        {o.labels.map((l, i) => {
          const share = total ? counts[i] / total : 0;
          return (
            <div class="dl-row" role="row">
              <span role="cell"><b>{l}</b></span>
              <span role="cell" class="dl-bar-cell">
                <span class="dl-bar" style={{ width: `${(share / maxShare) * 100}%` }} />
                <span class="dl-expect" style={{ left: `${(o.chance[i] / maxShare) * 100}%` }} title="Expected" />
              </span>
              <span role="cell" class="n">{counts[i]}</span>
              <span role="cell" class="n">{total ? pct(share) : "–"}</span>
              <span role="cell" class="n muted">{pct(o.chance[i])}</span>
            </div>
          );
        })}
      </div>
      <p class="isl-status">Bars show what happened. The thin line shows the expected chance. Roll more and watch them meet.</p>
    </div>
  );
}
