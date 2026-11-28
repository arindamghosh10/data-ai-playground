import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { orders } from "../../data/datasets";
import "../islands/islands.css";

type Fn = "SUM" | "COUNT" | "AVG" | "MAX" | "MIN";
const FNS: Fn[] = ["SUM", "COUNT", "AVG", "MAX", "MIN"];
const WORD: Record<Fn, string> = { SUM: "adds up", COUNT: "counts", AVG: "averages", MAX: "keeps the biggest of", MIN: "keeps the smallest of" };
const COLOR: Record<string, string> = { "New York": "1", London: "2", Tokyo: "3" };

export function aggregate(fn: Fn, v: number[]): number {
  if (fn === "COUNT") return v.length;
  if (fn === "MAX") return Math.max(...v);
  if (fn === "MIN") return Math.min(...v);
  const s = v.reduce((a, b) => a + b, 0);
  return fn === "SUM" ? s : Math.round((s / v.length) * 10) / 10;
}

export function groups(fn: Fn) {
  const m = new Map<string, number[]>();
  orders.forEach((o) => m.set(o.city, [...(m.get(o.city) ?? []), o.amount]));
  return [...m.entries()].map(([city, v]) => ({ city, v, val: aggregate(fn, v) })).sort((a, b) => b.val - a.val || a.city.localeCompare(b.city));
}

const STEPS = 4;

/** "Explain with animation" for GROUP BY: rows get colored by city, slide into groups, then collapse to one row each. */
export default function GroupByAnimation() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fn, setFn] = useState<Fn>("SUM");
  const stage = useRef<HTMLDivElement>(null);
  const prevTops = useRef<Record<string, number>>({});
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Remember row positions before each render, then animate from old to new (FLIP).
  const snapshot = () => {
    const tops: Record<string, number> = {};
    stage.current?.querySelectorAll<HTMLElement>(".anim-row").forEach((r) => (tops[r.dataset.id!] = r.getBoundingClientRect().top));
    prevTops.current = tops;
  };
  const go = (n: number) => { snapshot(); setStep(n); };

  useLayoutEffect(() => {
    if (reduce || !stage.current) return;
    stage.current.querySelectorAll<HTMLElement>(".anim-row").forEach((r) => {
      const before = prevTops.current[r.dataset.id!];
      if (before === undefined) return;
      const dy = before - r.getBoundingClientRect().top;
      if (dy) r.animate([{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }], { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
    prevTops.current = {};
  }, [step]);

  useEffect(() => {
    if (!playing) return;
    if (step >= STEPS - 1) { setPlaying(false); return; }
    const t = setTimeout(() => go(step + 1), 2600);
    return () => clearTimeout(t);
  }, [playing, step]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    setStep(0);
    setPlaying(next && !reduce);
  };

  const captions = [
    "Here are Maya's 8 orders, in the order they happened.",
    "Look at the city column. Each city gets its own color.",
    "GROUP BY city: rows with the same city move together into one group.",
    `${fn}(amount) ${WORD[fn]} each group, so every city becomes one row.`,
  ];
  const list = step >= 2 ? [...orders].sort((a, b) => a.city.localeCompare(b.city) || a.order_id - b.order_id) : orders;

  return (
    <div class="pg">
      <button type="button" class="btn sun" style="align-self:flex-start" aria-expanded={open} onClick={toggle}>
        {open ? "✕ Hide animation" : "▶ Explain with animation"}
      </button>
      {open && (
        <div class="anim">
          <p class="anim-cap" aria-live="polite"><span class="n">{step + 1}/{STEPS}</span>{captions[step]}</p>
          {step === STEPS - 1 && (
            <div class="isl-tabs" role="group" aria-label="Choose a function">
              {FNS.map((f) => <button type="button" class="isl-tab" aria-selected={f === fn} onClick={() => setFn(f)}>{f}</button>)}
            </div>
          )}
          <div ref={stage} class={`anim-stage${step >= 1 ? " colored" : ""}`}>
            {step < STEPS - 1
              ? list.map((o, k) => (
                  <div key={o.order_id} class={`anim-row${step >= 2 && k > 0 && list[k - 1].city !== o.city ? " gap" : ""}`} data-id={o.order_id} data-c={COLOR[o.city]}>
                    <span class="id">#{o.order_id}</span><span class="city">{o.city}</span><span class="amt">${o.amount}</span>
                  </div>
                ))
              : groups(fn).map((g, k) => (
                  <div key={g.city + fn} class="anim-sum" data-c={COLOR[g.city]} style={{ animationDelay: `${k * 120}ms` }}>
                    <span>{g.city}<small>{g.v.length} orders: {g.v.map((x) => "$" + x).join(" + ")}</small></span>
                    <span>{fn === "COUNT" ? g.val : "$" + g.val}</span>
                  </div>
                ))}
          </div>
          <div class="row" style="justify-content:space-between">
            <div class="anim-dots" aria-hidden="true">{Array.from({ length: STEPS }, (_, k) => <span class={k <= step ? "on" : ""} />)}</div>
            <div class="row">
              <button type="button" class="btn ghost small" disabled={step === 0} onClick={() => { setPlaying(false); go(step - 1); }}>← Back</button>
              <button type="button" class="btn ghost small" onClick={() => { if (step === STEPS - 1 && !playing) go(0); setPlaying(!playing); }}>{playing ? "⏸ Pause" : "▶ Play"}</button>
              <button type="button" class="btn small" onClick={() => { setPlaying(false); go(step === STEPS - 1 ? 0 : step + 1); }}>{step === STEPS - 1 ? "↺ Replay" : "Next →"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
