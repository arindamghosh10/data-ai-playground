import { useState } from "preact/hooks";
import { highlight, type Lang } from "../../lib/highlight";
import "./islands.css";

interface Line { code: string; why: string }

/** Code where every line has an "Explain" button. */
export default function CodeExplain({ lines, lang = "sql" }: { lines: Line[]; lang?: Lang }) {
  const [on, setOn] = useState<number | null>(null);
  return (
    <div class="pg">
      <div class="cx" role="list">
        {lines.map((l, i) => (
          <div class={`cx-line${on === i ? " on" : ""}`} role="listitem">
            <span class="cx-ln">{i + 1}</span>
            <span class="cx-src" dangerouslySetInnerHTML={{ __html: highlight(l.code, lang) }} />
            <button type="button" class="cx-q" aria-pressed={on === i} aria-label={`Explain line ${i + 1}`} onClick={() => setOn(on === i ? null : i)}>?</button>
          </div>
        ))}
      </div>
      <p class="cx-explain" aria-live="polite">
        {on === null ? "Tap ? on a line to see what it does." : <><b>Line {on + 1}:</b> {lines[on].why}</>}
      </p>
    </div>
  );
}
