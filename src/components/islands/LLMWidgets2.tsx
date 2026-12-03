/** Interactive widgets for the LLMs & GenAI track, part 2: search, RAG, fine-tuning vs RAG, evals, cost, safety. */
import { useState } from "preact/hooks";
import { Slider, Tile, num } from "./MLWidgets";
import { EVAL_ROWS, TICKETS } from "../../lib/llmdata";
import { buildRagPrompt, keywordPass, looksLikeInjection, recommend, redact, searchFaq, type TaskNeeds } from "../../lib/llmlab";
import "./islands.css";

const pct = (v: number) => `${Math.round(v * 100)}%`;
const usd = (v: number) => `$${v < 10 ? v.toFixed(2) : Math.round(v).toLocaleString("en-US")}`;

const SEARCH_EXAMPLES = ["My delivery drink arrived cold", "which milk can I get in my latte", "I want my money back", "can I bring my dog"];
/** Embeddings & vector search: type a question and see which help-center articles score highest. */
export function SearchLab() {
  const [q, setQ] = useState(SEARCH_EXAMPLES[0]);
  const hits = searchFaq(q).slice(0, 3);
  const best = hits[0]?.score ?? 0;
  return (
    <div class="pg">
      <label class="llm-field"><span>Search the help center</span>
        <input type="search" value={q} maxLength={100} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
      </label>
      <div class="dl-words" role="group" aria-label="Example questions">
        {SEARCH_EXAMPLES.map((s) => <button type="button" class="btn small ghost" aria-pressed={q === s} onClick={() => setQ(s)}>{s}</button>)}
      </div>
      <ol class="llm-hits" aria-live="polite">
        {hits.map((h) => (
          <li class={h.score > 0 ? "" : "llm-dim"}>
            <span class="llm-hit-title">{h.title}</span>
            <span class="att-bar"><span style={`width:${Math.round(h.score * 100)}%`} /></span>
            <span class="dl-bar-val">{h.score.toFixed(2)}</span>
            {h.words.length > 0 && <span class="llm-hit-words">shared words: {h.words.join(", ")}</span>}
          </li>
        ))}
      </ol>
      <p class="isl-status">{best === 0 ? "No article shares a word with the question, so every score is 0. Word vectors can't see that \"money back\" means \"refund\": embedding models can." : best < 0.2 ? "A weak match: only a common word or two are shared. Don't trust it blindly." : "The top article shares the question's most telling words. Scores are cosine similarity: 1 would be identical."}</p>
    </div>
  );
}

const RAG_QUESTIONS = ["My delivery came cold, what can you do?", "is oat milk free in the loyalty app", "do gift cards expire", "Do you sell bicycles?", "I want my money back"];
/** RAG: choose a question, how many articles to retrieve and the minimum score, and see the prompt the model would get. */
export function RAGLab() {
  const [q, setQ] = useState(RAG_QUESTIONS[0]);
  const [k, setK] = useState(2);
  const [min, setMin] = useState(0.2);
  const hits = searchFaq(q).slice(0, k);
  const prompt = buildRagPrompt(q, k, min);
  return (
    <div class="pg">
      <label class="dl-select llm-select">Question: <select value={q} onChange={(e) => setQ((e.target as HTMLSelectElement).value)}>{RAG_QUESTIONS.map((s) => <option value={s}>{s}</option>)}</select></label>
      <div class="mw-weights">
        <Slider label="Articles to retrieve (k)" value={k} min={1} max={3} step={1} onInput={setK} />
        <Slider label="Minimum score" value={min} min={0} max={0.5} step={0.05} onInput={setMin} fmt={(v) => num(v, 2)} />
      </div>
      <ul class="llm-list llm-plain" aria-live="polite">
        {hits.map((h) => <li class={Math.round(h.score * 100) / 100 >= min ? "llm-in" : "llm-out"}>{Math.round(h.score * 100) / 100 >= min ? "✓" : "✗"} {h.id} ({h.score.toFixed(2)})</li>)}
      </ul>
      {prompt ? <pre class="llm-pre" tabIndex={0} aria-label="The prompt sent to the model">{prompt}</pre> : <p class="llm-verdict llm-bad" aria-live="polite">No article is good enough: reply "I don't know" without calling the model.</p>}
      <p class="isl-status">{!prompt ? "Refusing is right when the help center can't answer. A low minimum score would send weak matches and invite a made-up answer." : min < 0.1 ? "With a very low minimum, weak matches get in: more tokens, and more chances for the model to use the wrong article." : "Only articles that match well go into the prompt, each tagged with an id the model must cite."}</p>
    </div>
  );
}

const NEEDS: { id: keyof TaskNeeds; label: string }[] = [
  { id: "factsChange", label: "The facts change often (menu, prices, policies)" },
  { id: "needsSources", label: "Answers must cite sources" },
  { id: "fixedStyle", label: "Needs a fixed style or format every time" },
  { id: "highVolume", label: "Very high volume, so cost and speed matter most" },
];
const WHY: Record<string, string> = {
  RAG: "Put the knowledge in the prompt at question time: it's always current and can be cited. Fine-tuning can't keep up with changing facts.",
  "fine-tuning": "Many examples of one fixed behavior: fine-tuning bakes the style in, so prompts get shorter and answers more consistent.",
  "fine-tuning a smaller model": "A simple, high-volume task with lots of examples: a small fine-tuned model can match a big one at a fraction of the cost.",
  prompting: "Start with a clear prompt (and a few examples). It's the fastest to change; move to RAG or fine-tuning only when an eval shows you need it.",
};
/** Fine-tuning vs RAG: describe the task and get a recommendation from the same rule as the Python example. */
export function DecisionLab() {
  const [t, setT] = useState<TaskNeeds>({ factsChange: false, needsSources: false, fixedStyle: true, examples: 100, highVolume: false });
  const rec = recommend(t);
  return (
    <div class="pg">
      <fieldset class="llm-parts llm-one"><legend>Your task</legend>
        {NEEDS.map((n) => <label class="ml-check"><input type="checkbox" checked={t[n.id] as boolean} onChange={(e) => setT({ ...t, [n.id]: (e.target as HTMLInputElement).checked })} /> {n.label}</label>)}
      </fieldset>
      <div class="mw-weights">
        <Slider label="Good examples you have" value={t.examples} min={0} max={5000} step={100} onInput={(v) => setT({ ...t, examples: v })} fmt={(v) => v.toLocaleString("en-US")} />
      </div>
      <p class="llm-verdict llm-ok" aria-live="polite">Start with: {rec}</p>
      <p class="isl-status">{WHY[rec]}</p>
    </div>
  );
}

/** Evaluating LLMs: grade two prompt versions with a keyword check or the saved judge scores, and spot regressions. */
export function GradeLab() {
  const [grader, setGrader] = useState<"keyword" | "judge">("keyword");
  const [onlyChanged, setOnlyChanged] = useState(false);
  const grade = (e: (typeof EVAL_ROWS)[number], v: "v1" | "v2") => (grader === "keyword" ? keywordPass(e.keyword, e[v]) : e[`judge_${v}`] >= 4);
  const rows = EVAL_ROWS.map((e) => ({ e, a: grade(e, "v1"), b: grade(e, "v2") }));
  const shown = onlyChanged ? rows.filter((r) => r.a !== r.b) : rows;
  const regress = rows.filter((r) => r.a && !r.b).length;
  return (
    <div class="pg">
      <div class="isl-tabs" role="group" aria-label="Grader">
        <button type="button" class="isl-tab" aria-selected={grader === "keyword"} onClick={() => setGrader("keyword")}>Keyword check</button>
        <button type="button" class="isl-tab" aria-selected={grader === "judge"} onClick={() => setGrader("judge")}>LLM judge (4+)</button>
      </div>
      <label class="ml-check"><input type="checkbox" checked={onlyChanged} onChange={(e) => setOnlyChanged((e.target as HTMLInputElement).checked)} /> Only questions where v1 and v2 differ</label>
      <div class="db-tiles" aria-live="polite">
        <Tile k="v1 passes" v={pct(rows.filter((r) => r.a).length / rows.length)} />
        <Tile k="v2 passes" v={pct(rows.filter((r) => r.b).length / rows.length)} />
        <Tile k="Regressions" v={String(regress)} s="passed v1, failed v2" />
      </div>
      <table class="mw-table llm-table">
        <thead><tr><th scope="col">Question</th><th scope="col">v1</th><th scope="col">v2</th></tr></thead>
        <tbody>
          {shown.map(({ e, a, b }) => (
            <tr class={a && !b ? "llm-regress" : ""}>
              <th scope="row">{e.question}</th>
              <td>{a ? "✓" : "✗"}<span class="visually-hidden">{a ? " pass" : " fail"}</span></td>
              <td>{b ? "✓" : "✗"}<span class="visually-hidden">{b ? " pass" : " fail"}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p class="isl-status">{grader === "keyword" ? "The keyword check is cheap and repeatable, but strict: an answer can be right without the exact words." : "The judge grades meaning and tone, but it's a model too: it passed \"Yes! Try our matcha latte.\" without the Tokyo detail. Check it against people."}</p>
    </div>
  );
}

const MODELS = { large: { label: "Large model", input: 4, output: 20, tps: 70 }, small: { label: "Small model", input: 1, output: 5, tps: 150 } };
/** Cost & speed: price a feature per day and per month, with caching, batching and model choice. */
export function CostCalc() {
  const [model, setModel] = useState<keyof typeof MODELS>("large");
  const [calls, setCalls] = useState(5000);
  const [input, setInput] = useState(2000);
  const [output, setOutput] = useState(150);
  const [cached, setCached] = useState(0);
  const [batch, setBatch] = useState(false);
  const m = MODELS[model];
  const cachedTokens = input * cached;
  const perCall = ((input - cachedTokens) * m.input + cachedTokens * m.input * 0.1 + output * m.output) / 1_000_000 * (batch ? 0.5 : 1);
  const seconds = 0.5 + output / m.tps;
  return (
    <div class="pg">
      <div class="isl-tabs" role="group" aria-label="Model">
        {(Object.keys(MODELS) as (keyof typeof MODELS)[]).map((k) => <button type="button" class="isl-tab" aria-selected={model === k} onClick={() => setModel(k)}>{MODELS[k].label}</button>)}
      </div>
      <div class="mw-weights">
        <Slider label="Calls per day" value={calls} min={100} max={50000} step={100} onInput={setCalls} fmt={(v) => v.toLocaleString("en-US")} />
        <Slider label="Input tokens per call" value={input} min={100} max={20000} step={100} onInput={setInput} fmt={(v) => v.toLocaleString("en-US")} />
        <Slider label="Output tokens per call" value={output} min={10} max={2000} step={10} onInput={setOutput} />
        <Slider label="Share of input read from the cache" value={cached} min={0} max={0.9} step={0.1} onInput={setCached} fmt={pct} />
      </div>
      <label class="ml-check"><input type="checkbox" checked={batch} onChange={(e) => setBatch((e.target as HTMLInputElement).checked)} /> Batch (about half price, answers within hours)</label>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Per call" v={`$${perCall.toFixed(4)}`} />
        <Tile k="Per month" v={usd(perCall * calls * 30)} s={`${usd(perCall * calls)} a day`} />
        <Tile k="Time per answer" v={batch ? "hours" : `≈ ${num(seconds, 1)} s`} s={batch ? "fine for nightly jobs" : `${m.tps} tokens/s after 0.5 s`} />
      </div>
      <p class="isl-status">Example prices per million tokens: {m.label.toLowerCase()} ${m.input} in, ${m.output} out; cached input at a tenth. {output * m.output > input * m.input ? "Output is the bigger part of this bill: ask for shorter answers." : cached < 0.5 && input > 1500 ? "Long inputs dominate: cache the parts every call shares." : "A balanced call."}</p>
    </div>
  );
}

/** Safety & guardrails: run a ticket through redaction and the injection check, or type your own. */
export function GuardrailLab() {
  const [i, setI] = useState(0);
  const [text, setText] = useState(TICKETS[0]);
  const r = redact(text);
  const injection = looksLikeInjection(text);
  const pick = (k: number) => { setI(k); setText(TICKETS[k]); };
  return (
    <div class="pg">
      <div class="dl-words" role="group" aria-label="Choose a ticket">
        {TICKETS.map((_, k) => <button type="button" class="btn small ghost" aria-pressed={i === k} onClick={() => pick(k)}>Ticket {k + 1}</button>)}
      </div>
      <label class="llm-field"><span>The customer's message (you can edit it)</span>
        <textarea rows={3} value={text} onInput={(e) => { setI(-1); setText((e.target as HTMLTextAreaElement).value); }} />
      </label>
      <p class="llm-sub">What the model and the logs see</p>
      <p class="llm-gen" aria-live="polite">{r.text}</p>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Removed" v={String(r.found.length)} s={r.found.length ? r.found.join(", ") : "no personal data"} />
        <Tile k="Injection?" v={injection ? "flagged" : "no"} />
        <Tile k="Route" v={injection ? "a person" : "assistant"} />
      </div>
      <p class="isl-status">{injection ? "This message tries to give the assistant new instructions. Send it to a person, and never let the model act on it." : r.found.length ? "Personal data is replaced by labels before the model sees it. The model can still help: it doesn't need these details to answer." : "Nothing to remove or flag. The output still gets checked before it's sent."}</p>
    </div>
  );
}
