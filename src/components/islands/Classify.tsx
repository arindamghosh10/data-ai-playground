import { useState } from "preact/hooks";
import "./islands.css";

interface Item { text: string; answer: string; why: string }

/** Sort items into categories, one tap each, with instant feedback and a score. */
export default function Classify({ items, categories, prompt }: { items: Item[]; categories: string[]; prompt: string }) {
  const [picks, setPicks] = useState<(string | null)[]>(items.map(() => null));
  const done = picks.filter((p) => p !== null).length;
  const right = picks.filter((p, i) => p === items[i].answer).length;
  return (
    <div class="pg">
      <p><b>{prompt}</b></p>
      <ol class="cl-list">
        {items.map((it, i) => {
          const p = picks[i];
          const ok = p === it.answer;
          return (
            <li class={`cl-item${p ? (ok ? " ok" : " no") : ""}`}>
              <span class="cl-text">{it.text}</span>
              <span class="cl-btns" role="group" aria-label={`Category for ${it.text}`}>
                {categories.map((c) => (
                  <button type="button" class="chip" aria-pressed={p === c} onClick={() => setPicks(picks.map((x, k) => (k === i ? c : x)))}>{c}</button>
                ))}
              </span>
              {p && <span class="cl-fb" aria-live="polite">{ok ? "✓ " : `✗ It's ${it.answer}. `}{it.why}</span>}
            </li>
          );
        })}
      </ol>
      <div class="row">
        <span class="isl-status" aria-live="polite">{done === items.length ? `Score: ${right} of ${items.length}` : `${done} of ${items.length} answered`}</span>
        {done > 0 && <button type="button" class="btn ghost small" onClick={() => setPicks(items.map(() => null))}>Start again</button>}
      </div>
    </div>
  );
}
