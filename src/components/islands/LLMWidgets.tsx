/** Interactive widgets for the LLMs & GenAI track, part 1: tokens, attention, training, prompting, API calls, structured outputs. */
import { useState } from "preact/hooks";
import { Slider, Tile, num } from "./MLWidgets";
import { RAW_OUTPUTS } from "../../lib/llmdata";
import { bigWords, checkOutput, cleanOutput, costOf, estimateTokens, generate, joinTokens, MERGES, nextWords, PROMPT_PARTS, type PromptPartId, splitWords, tokensOf } from "../../lib/llmlab";
import { LLMF } from "../../data/llm";
import "./islands.css";

const pct = (v: number) => `${Math.round(v * 100)}%`;
const usd = (v: number) => (v >= 1 ? `$${v.toLocaleString("en-US", { maximumFractionDigits: 2 })}` : `$${v.toFixed(v >= 0.01 ? 3 : 6)}`);

/** Tokens: type text and watch the tokenizer cut it into pieces; change how many merges it learned. */
export function TokenizerLab() {
  const [text, setText] = useState("The strawberry latte was perfect.");
  const [merges, setMerges] = useState(60);
  const toks = tokensOf(text, MERGES.slice(0, merges));
  const words = splitWords(text).filter((w) => /[a-z0-9]/i.test(w)).length;
  return (
    <div class="pg">
      <label class="llm-field"><span>Text to tokenize</span>
        <input type="text" value={text} maxLength={120} onInput={(e) => setText((e.target as HTMLInputElement).value)} />
      </label>
      <div class="mw-weights">
        <Slider label="Merges learned" value={merges} min={0} max={60} step={1} onInput={setMerges} />
      </div>
      <p class="llm-toks" aria-label={`${toks.length} tokens: ${toks.join(", ")}`}>
        {toks.map((t, i) => <span class="llm-tok" data-c={i % 3}>{t}</span>)}
      </p>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Characters" v={String(text.length)} />
        <Tile k="Words" v={String(words)} />
        <Tile k="Tokens" v={String(toks.length)} s={toks.length ? `${num(text.length / toks.length, 1)} characters each` : undefined} />
      </div>
      <p class="isl-status">{merges === 0 ? "With no merges, every letter is its own token: very long inputs, nothing learned." : merges < 20 ? "Only the most common pairs are merged yet: short pieces like \"th\" and \"an\"." : "Words that are common in the café text are one token. New words (try \"blueberry\" or your name) are split into pieces."}</p>
    </div>
  );
}

const ATT = ["the", "latte", "was", "cold", "so", "i"];
const CONTEXTS = [1_000, 4_000, 16_000, 64_000, 200_000, 1_000_000];
/** Attention in an LLM: where each token looks (with the causal mask), and how the work grows with context length. */
export function ContextLab() {
  const [tok, setTok] = useState(3);
  const [ci, setCi] = useState(0);
  const [cache, setCache] = useState(true);
  const row = LLMF.attWeights[tok] ?? [];
  const top = row.indexOf(Math.max(...row));
  const n = CONTEXTS[ci], newTokens = 500;
  // Work to write `newTokens` tokens after an n-token prompt: with a cache each step scores one row; without, the whole square again.
  let work = 0;
  for (let t = 1; t <= newTokens; t++) work += cache ? n + t : (n + t) ** 2;
  const base = (() => { let w = 0; for (let t = 1; t <= newTokens; t++) w += 1_000 + t; return w; })();
  return (
    <div class="pg">
      <p class="llm-sub">Where does a token look?</p>
      <div class="dl-words" role="group" aria-label="Choose the token that is looking">
        {ATT.map((s, i) => <button type="button" class="btn small ghost" aria-pressed={tok === i} onClick={() => setTok(i)}>{s}</button>)}
      </div>
      <ul class="dl-bars llm-bars" aria-live="polite" aria-label={`Attention from ${ATT[tok]}`}>
        {ATT.map((s, i) => (
          <li class={i === top ? "dl-top" : ""}>
            <span class="dl-bar-label">{s}</span>
            <span class="att-bar"><span style={`width:${Math.round((row[i] ?? 0) * 100)}%`} /></span>
            <span class="dl-bar-val">{i > tok ? "masked" : num(row[i] ?? 0, 2)}</span>
          </li>
        ))}
      </ul>
      <p class="llm-sub">How much work is a long context?</p>
      <div class="mw-weights">
        <Slider label="Prompt length (tokens)" value={ci} min={0} max={CONTEXTS.length - 1} step={1} onInput={setCi} fmt={(i) => CONTEXTS[i].toLocaleString("en-US")} />
      </div>
      <label class="ml-check"><input type="checkbox" checked={cache} onChange={(e) => setCache((e.target as HTMLInputElement).checked)} /> Use a KV cache</label>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Prompt" v={n.toLocaleString("en-US")} s="tokens" />
        <Tile k="Attention pairs" v={bigWords(n * n)} s="to read the prompt" />
        <Tile k="Work to write 500 tokens" v={`${Math.round(work / base).toLocaleString("en-US")}×`} s="vs. 1,000 tokens with a cache" />
      </div>
      <p class="isl-status">{cache ? "With a cache, writing each new token only scores one new row, so work grows in step with the prompt length." : "Without a cache, every new token recomputes the whole square: the work explodes as the prompt grows."}</p>
    </div>
  );
}

/** How LLMs are trained: next-word probabilities and sampling with a temperature. */
export function NextTokenLab() {
  const [word, setWord] = useState("was");
  const [temp, setTemp] = useState(1);
  const [start, setStart] = useState("i");
  const [seed, setSeed] = useState(1);
  const probs = nextWords(word, temp).slice(0, 6);
  const text = generate(start, temp, seed);
  return (
    <div class="pg">
      <div class="row">
        <label class="dl-select">After the word: <select value={word} onChange={(e) => setWord((e.target as HTMLSelectElement).value)}>{["the", "was", "cold", "and", "i", "latte"].map((w) => <option value={w}>{w}</option>)}</select></label>
      </div>
      <div class="mw-weights">
        <Slider label="Temperature" value={temp} min={0.2} max={2} step={0.1} onInput={setTemp} fmt={(v) => num(v, 1)} />
      </div>
      <ul class="dl-bars" aria-live="polite" aria-label={`Next-word probabilities after ${word}`}>
        {probs.map((p, i) => (
          <li class={i === 0 ? "dl-top" : ""}>
            <span class="dl-bar-label">{p.word}</span>
            <span class="att-bar"><span style={`width:${Math.round(p.p * 100)}%`} /></span>
            <span class="dl-bar-val">{pct(p.p)}</span>
          </li>
        ))}
      </ul>
      <div class="row">
        <label class="dl-select">Start with: <select value={start} onChange={(e) => setStart((e.target as HTMLSelectElement).value)}>{["i", "the", "my", "we"].map((w) => <option value={w}>{w}</option>)}</select></label>
        <button type="button" class="btn small" onClick={() => setSeed(seed + 1)}>Generate again</button>
      </div>
      <p class="llm-gen" aria-live="polite">{joinTokens(text)}</p>
      <p class="isl-status">{temp < 0.6 ? "Low temperature: the favorite word almost always wins, so the text is predictable and repeats itself." : temp > 1.4 ? "High temperature: rare words get picked more often. More variety, more nonsense." : "Temperature 1 samples the probabilities as learned."} The model only knows which word follows which, so sentences drift: an LLM looks at the whole context instead.</p>
    </div>
  );
}

const PART_WHY: Record<PromptPartId, string> = {
  role: "No role: the tone may not fit your brand.",
  task: "No task: the model has to guess what you want.",
  context: "No context: it can't know your free-drink policy, so it may promise something else.",
  input: "No input: there's nothing to classify.",
  format: "No format: the answer's shape changes from call to call, and your code breaks.",
  example: "No example: fine for simple tasks, but examples make tone and format much more consistent.",
};
/** Prompting: switch the parts of a prompt on and off and see what is missing. */
export function PromptBuilder() {
  const [on, setOn] = useState<Record<PromptPartId, boolean>>({ role: false, task: true, context: false, input: true, format: false, example: false });
  const parts = PROMPT_PARTS.filter((p) => on[p.id]);
  const prompt = parts.map((p) => p.text).join("\n\n");
  const missing = PROMPT_PARTS.filter((p) => !on[p.id]);
  return (
    <div class="pg">
      <fieldset class="llm-parts"><legend>Parts of the prompt</legend>
        {PROMPT_PARTS.map((p) => <label class="ml-check"><input type="checkbox" checked={on[p.id]} onChange={(e) => setOn({ ...on, [p.id]: (e.target as HTMLInputElement).checked })} /> {p.label}</label>)}
      </fieldset>
      <pre class="llm-pre" aria-label="The prompt">{prompt || "(empty prompt)"}</pre>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Parts" v={`${parts.length} of ${PROMPT_PARTS.length}`} />
        <Tile k="Characters" v={String(prompt.length)} />
        <Tile k="≈ Tokens" v={String(estimateTokens(prompt))} s="characters ÷ 4" />
      </div>
      {missing.length ? <ul class="llm-list">{missing.map((p) => <li>{PART_WHY[p.id]}</li>)}</ul> : <p class="isl-status">A complete prompt: clear role, task, context, separated input, an exact format and an example. Now test it on many real reviews.</p>}
    </div>
  );
}

/** Calling an API: build a request and see its body, its tokens and its cost. */
export function RequestBuilder() {
  const [turns, setTurns] = useState(1);
  const [system, setSystem] = useState(true);
  const [maxTokens, setMaxTokens] = useState(300);
  const [out, setOut] = useState(80);
  const sys = "You are a friendly support assistant for a café chain.";
  const messages: { role: string; content: string }[] = [];
  for (let i = 1; i < turns; i++) {
    messages.push({ role: "user", content: `Question ${i}…` }, { role: "assistant", content: `Answer ${i}…` });
  }
  messages.push({ role: "user", content: "My latte arrived cold. Can you help?" });
  const body = { model: "claude-opus-5-5", max_tokens: maxTokens, ...(system ? { system: sys } : {}), messages };
  // Each earlier turn is assumed to be about 30 tokens of question and 80 of answer.
  const inTokens = estimateTokens((system ? sys : "") + "My latte arrived cold. Can you help?") + (turns - 1) * 110;
  const written = Math.min(out, maxTokens);
  const cost = costOf(inTokens, written);
  return (
    <div class="pg">
      <div class="mw-weights">
        <Slider label="Turns in the conversation" value={turns} min={1} max={10} step={1} onInput={setTurns} />
        <Slider label="max_tokens" value={maxTokens} min={50} max={1000} step={50} onInput={setMaxTokens} />
        <Slider label="Length of the answer the model wants to write" value={out} min={20} max={600} step={20} onInput={setOut} fmt={(v) => `${v} tokens`} />
      </div>
      <label class="ml-check"><input type="checkbox" checked={system} onChange={(e) => setSystem((e.target as HTMLInputElement).checked)} /> System prompt</label>
      <pre class="llm-pre llm-json" tabIndex={0} aria-label="Request body">{JSON.stringify(body, null, 2)}</pre>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Input tokens" v={`≈ ${inTokens}`} />
        <Tile k="Output tokens" v={String(written)} s={out > maxTokens ? "stop_reason: max_tokens" : "stop_reason: end_turn"} />
        <Tile k="Cost" v={usd(cost)} s={`${usd(cost * 1000)} per 1,000 calls`} />
      </div>
      <p class="isl-status">{out > maxTokens ? "The answer is cut off at max_tokens. Check stop_reason before you use it." : turns > 1 ? "Every turn sends the whole history again, so the input grows with each turn." : "Example prices: $4 per million input tokens and $20 per million output tokens."}</p>
    </div>
  );
}

/** Structured outputs: check raw model answers, with or without cleanup, or type your own. */
export function JSONValidator() {
  const [i, setI] = useState(1);
  const [text, setText] = useState(RAW_OUTPUTS[1]);
  const [clean, setClean] = useState(false);
  const used = clean ? cleanOutput(text) : text;
  const verdict = checkOutput(used);
  const pick = (k: number) => { setI(k); setText(RAW_OUTPUTS[k]); };
  return (
    <div class="pg">
      <div class="dl-words" role="group" aria-label="Choose a model answer">
        {RAW_OUTPUTS.map((_, k) => <button type="button" class="btn small ghost" aria-pressed={i === k} onClick={() => pick(k)}>Answer {k + 1}</button>)}
      </div>
      <label class="llm-field"><span>The model's answer (you can edit it)</span>
        <textarea rows={5} value={text} spellcheck={false} onInput={(e) => { setI(-1); setText((e.target as HTMLTextAreaElement).value); }} />
      </label>
      <label class="ml-check"><input type="checkbox" checked={clean} onChange={(e) => setClean((e.target as HTMLInputElement).checked)} /> Clean up first (remove code fences and text around the JSON)</label>
      <p class={`llm-verdict ${verdict === "ok" ? "llm-ok" : "llm-bad"}`} aria-live="polite">{verdict === "ok" ? "✓ ok: safe to use" : `✗ ${verdict}`}</p>
      <p class="isl-status">{verdict === "ok" ? "Every field is present, with the right type and an allowed label." : verdict === "not valid JSON" ? "The parser can't read it. Look for code fences, extra words or single quotes." : "It's JSON, but not the shape we asked for. Cleanup can't fix wrong values: retry, or use structured outputs."}</p>
    </div>
  );
}
