import { useMemo, useState } from "preact/hooks";
import { display, evaluate, referencedCells, SheetError, cellName } from "../../lib/sheet";
import { shopGrid } from "../../data/sheets";
import "./islands.css";

interface Props {
  initial: string;
  withCities?: boolean;
  examples?: string[];
  /** A challenge: the learner's formula should produce this value. */
  goal?: { value: string; text: string };
  label?: string;
}

/** A mini spreadsheet: Maya's data plus a formula box that evaluates live and highlights the cells it reads. */
export default function SheetLab({ initial, withCities = false, examples = [], goal, label = "Formula" }: Props) {
  const grid = useMemo(() => shopGrid(withCities), [withCities]);
  const [f, setF] = useState(initial);
  const result = evaluate(f, grid);
  const refs = new Set(referencedCells(f));
  const cols = withCities ? 7 : 4;
  const rows = 9;
  const isErr = result instanceof SheetError;
  const solved = goal && !isErr && display(result) === goal.value && f.trim().startsWith("=");
  const id = useMemo(() => "sl" + Math.random().toString(36).slice(2, 7), []);

  return (
    <div class="pg sl">
      <div class="sl-scroll">
        <table class="sl-grid" aria-label="Spreadsheet with Maya's orders">
          <thead><tr><th class="sl-corner" />{Array.from({ length: cols }, (_, c) => <th scope="col">{String.fromCharCode(65 + c)}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: rows }, (_, r) => (
              <tr>
                <th scope="row">{r + 1}</th>
                {Array.from({ length: cols }, (_, c) => {
                  const name = cellName(c + 1, r + 1);
                  const v = grid[name] ?? null;
                  return <td class={`${refs.has(name) ? "sl-ref" : ""} ${r === 0 && v !== null ? "sl-head" : ""} ${typeof v === "number" ? "n" : ""}`} title={name}>{v ?? ""}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <label class="sl-bar" for={id}>
        <span class="sl-fx">fx</span>
        <input id={id} class="sl-input" value={f} spellcheck={false} autocapitalize="off" autocomplete="off" aria-label={label}
          onInput={(e) => setF((e.target as HTMLInputElement).value)} />
      </label>
      <div class={`sl-result${isErr ? " bad" : ""}${solved ? " good" : ""}`} aria-live="polite">
        <span class="sl-rlabel">Result</span>
        <b class="sl-value">{display(result) || "(empty)"}</b>
        {isErr && <span class="sl-why">{(result as SheetError).why}</span>}
        {!isErr && !f.trim().startsWith("=") && f.trim() !== "" && <span class="sl-why">Formulas start with =. Without it, this is just text.</span>}
      </div>
      {goal && <p class={`sl-goal${solved ? " done" : ""}`}>{solved ? "✓ Challenge solved: " : "Challenge: "}{goal.text}</p>}
      {examples.length > 0 && (
        <div class="row">
          <span class="isl-status">Try:</span>
          {examples.map((x) => <button type="button" class="chip sl-ex" onClick={() => setF(x)}>{x}</button>)}
        </div>
      )}
    </div>
  );
}
