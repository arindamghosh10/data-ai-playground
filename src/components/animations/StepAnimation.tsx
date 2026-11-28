import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import "../islands/islands.css";

/**
 * A data-driven "Explain with animation". Each step shows one or more small tables plus a caption.
 * Rows keep their `id` between steps, so they slide to new positions; rows can be highlighted,
 * dimmed or shown as new. Columns can be highlighted or dimmed.
 */
export type RowState = "hit" | "dim" | "new" | "out";
export interface AnimRow { id: string | number; cells: (string | number | null)[]; state?: RowState }
export interface AnimTable { title?: string; columns: string[]; rows: AnimRow[]; hotCols?: number[]; dimCols?: number[] }
export interface AnimStep { caption: string; tables: AnimTable[] }

const show = (v: string | number | null) => (v === null ? "NULL" : String(v));

export default function StepAnimation({ steps, label = "Explain with animation" }: { steps: AnimStep[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const before = useRef<Record<string, number>>({});
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const last = steps.length - 1;

  const go = (n: number) => {
    const tops: Record<string, number> = {};
    stage.current?.querySelectorAll<HTMLElement>("[data-key]").forEach((r) => (tops[r.dataset.key!] = r.getBoundingClientRect().top));
    before.current = tops;
    setStep(n);
  };

  useLayoutEffect(() => {
    if (reduce || !stage.current) return;
    stage.current.querySelectorAll<HTMLElement>("[data-key]").forEach((r) => {
      const b = before.current[r.dataset.key!];
      if (b === undefined) return;
      const dy = b - r.getBoundingClientRect().top;
      if (Math.abs(dy) > 1) r.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
    before.current = {};
  }, [step]);

  useEffect(() => {
    if (!playing) return;
    if (step >= last) { setPlaying(false); return; }
    const t = setTimeout(() => go(step + 1), 2800);
    return () => clearTimeout(t);
  }, [playing, step]);

  const s = steps[step];
  return (
    <div class="pg">
      <button type="button" class="btn sun" style="align-self:flex-start" aria-expanded={open} onClick={() => { const n = !open; setOpen(n); setStep(0); setPlaying(n && !reduce); }}>
        {open ? "✕ Hide animation" : `▶ ${label}`}
      </button>
      {open && (
        <div class="anim">
          <p class="anim-cap" aria-live="polite"><span class="n">{step + 1}/{steps.length}</span>{s.caption}</p>
          <div ref={stage} class="sa-tables">
            {s.tables.map((t, ti) => (
              <div class="sa-table">
                {t.title && <p class="sa-title">{t.title}</p>}
                <div class="sa-scroll">
                  <table>
                    <thead><tr>{t.columns.map((c, ci) => <th class={`${t.hotCols?.includes(ci) ? "sa-hot" : ""} ${t.dimCols?.includes(ci) ? "sa-dimc" : ""}`}>{c}</th>)}</tr></thead>
                    <tbody>
                      {t.rows.map((r) => (
                        <tr key={`${ti}-${r.id}`} data-key={`${ti}-${r.id}`} class={`sa-row ${r.state ? "sa-" + r.state : ""}`}>
                          {r.cells.map((v, ci) => <td class={`${typeof v === "number" ? "n" : ""} ${t.hotCols?.includes(ci) ? "sa-hot" : ""} ${t.dimCols?.includes(ci) ? "sa-dimc" : ""} ${v === null ? "sa-null" : ""}`}>{show(v)}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
          <div class="row" style="justify-content:space-between">
            <div class="anim-dots" aria-hidden="true">{steps.map((_, k) => <span class={k <= step ? "on" : ""} />)}</div>
            <div class="row">
              <button type="button" class="btn ghost small" disabled={step === 0} onClick={() => { setPlaying(false); go(step - 1); }}>← Back</button>
              <button type="button" class="btn ghost small" onClick={() => { if (step === last && !playing) go(0); setPlaying(!playing); }}>{playing ? "⏸ Pause" : "▶ Play"}</button>
              <button type="button" class="btn small" onClick={() => { setPlaying(false); go(step === last ? 0 : step + 1); }}>{step === last ? "↺ Replay" : "Next →"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
