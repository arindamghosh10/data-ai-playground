/**
 * Small, exact TypeScript versions of the LLM track's Python examples (tokenizer, next-word model, JSON checks,
 * prompt checklist), used by the widgets and animations. tests/unit/llm-track-facts.test.ts checks they agree
 * with the Python code.
 */
import { CORPUS_TEXT, FAQ } from "./llmdata";
import { ENGLISH_STOP_WORDS } from "./stopwords";

// ---------- tokens: byte-pair encoding (BPE) on letters ----------
/** Split text into words, single symbols and digits, as the Python examples do: re.findall(r"[a-z]+|[^\sa-z]", text.lower()). */
export const splitWords = (text: string) => text.toLowerCase().match(/[a-z]+|[^\sa-z]/g) ?? [];
const mergePair = (parts: string[], a: string, b: string) => {
  const out: string[] = [];
  for (let i = 0; i < parts.length; ) {
    if (i + 1 < parts.length && parts[i] === a && parts[i + 1] === b) { out.push(a + b); i += 2; }
    else { out.push(parts[i]); i += 1; }
  }
  return out;
};
const cmpPair = (p: [string, string], q: [string, string]) => (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : p[1] < q[1] ? -1 : p[1] > q[1] ? 1 : 0);
/** Learn `n` merges: each step joins the most frequent neighboring pair (ties: the alphabetically first pair). */
export function trainBpe(text: string, n: number) {
  const counts = new Map<string, number>();
  for (const w of splitWords(text)) counts.set(w, (counts.get(w) ?? 0) + 1);
  let vocab = new Map([...counts.keys()].map((w) => [w, [...w]]));
  const merges: [string, string][] = [];
  for (let step = 0; step < n; step++) {
    const pairs = new Map<string, { p: [string, string]; n: number }>();
    for (const [w, c] of counts) {
      const parts = vocab.get(w)!;
      for (let i = 0; i + 1 < parts.length; i++) {
        const key = parts[i] + "\u0000" + parts[i + 1];
        const e = pairs.get(key) ?? { p: [parts[i], parts[i + 1]] as [string, string], n: 0 };
        e.n += c; pairs.set(key, e);
      }
    }
    if (!pairs.size) break;
    const best = [...pairs.values()].reduce((a, b) => (b.n > a.n || (b.n === a.n && cmpPair(b.p, a.p) < 0) ? b : a)).p;
    merges.push(best);
    vocab = new Map([...vocab].map(([w, parts]) => [w, mergePair(parts, best[0], best[1])]));
  }
  return merges;
}
export const MERGES = trainBpe(CORPUS_TEXT, 60);
/** Tokenize text with learned merges (applied in the order they were learned). */
export function encode(text: string, merges = MERGES) {
  return splitWords(text).map((w) => merges.reduce((parts, [a, b]) => mergePair(parts, a, b), [...w]));
}
export const tokensOf = (text: string, merges = MERGES) => encode(text, merges).flat();

// ---------- training: a next-word (bigram) model ----------
export const WORDS = splitWords(CORPUS_TEXT);
export const FOLLOWING: Map<string, Map<string, number>> = (() => {
  const m = new Map<string, Map<string, number>>();
  for (let i = 0; i + 1 < WORDS.length; i++) {
    const c = m.get(WORDS[i]) ?? new Map<string, number>();
    c.set(WORDS[i + 1], (c.get(WORDS[i + 1]) ?? 0) + 1);
    m.set(WORDS[i], c);
  }
  return m;
})();
/** Next-word probabilities after `word`, most likely first (ties keep first-seen order, like Python's Counter.most_common). */
export function nextWords(word: string, temperature = 1) {
  const c = FOLLOWING.get(word);
  if (!c) return [];
  const entries = [...c.entries()];
  const total = entries.reduce((s, [, n]) => s + n, 0);
  const scaled = entries.map(([w, n]) => [w, (n / total) ** (1 / temperature)] as const);
  const z = scaled.reduce((s, [, v]) => s + v, 0);
  return scaled.map(([w, v]) => ({ word: w, p: v / z })).sort((a, b) => b.p - a.p);
}

// ---------- generating text, as the widget does ----------
// A small seeded random generator (mulberry32), so "Generate" is repeatable and testable.
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Generate text with the next-word model, sampling with a temperature. */
export function generate(start: string, temperature: number, seed: number, max = 15) {
  const rand = rng(seed);
  const out = [start];
  while (out.length < max && out[out.length - 1] !== ".") {
    const probs = nextWords(out[out.length - 1], temperature);
    if (!probs.length) break;
    let u = rand(), pick = probs[probs.length - 1].word;
    for (const p of probs) { if ((u -= p.p) <= 0) { pick = p.word; break; } }
    out.push(pick);
  }
  return out;
}

// ---------- attention widget helpers ----------
/** 1,000,000 → "1 million", 4,096,000,000 → "4.1 billion". */
export const bigWords = (v: number) => {
  for (const [n, w] of [[1e12, "trillion"], [1e9, "billion"], [1e6, "million"]] as const) if (v >= n) return `${Math.round((v / n) * 10) / 10} ${w}`;
  return v.toLocaleString("en-US");
};
/** Generated tokens as text: no space before punctuation. */
export const joinTokens = (t: string[]) => t.join(" ").replace(/ ([.,!?])/g, "$1");


// ---------- prompting: a checklist for a prompt ----------
export const PROMPT_PARTS = [
  { id: "role", label: "Role", text: "You are a friendly support assistant for a café chain with shops in London, New York and Tokyo." },
  { id: "task", label: "Task", text: "Classify the review below as positive, neutral or negative, then draft a short reply." },
  { id: "context", label: "Context", text: "If a drink was wrong or cold, we offer a free drink through the loyalty app." },
  { id: "input", label: "Input in tags", text: "<review>\nThe latte was cold and nobody said sorry.\n</review>" },
  { id: "format", label: "Output format", text: "Answer in two lines: the label on line 1, the reply (under 40 words) on line 2." },
  { id: "example", label: "An example", text: "Example:\n<review>Lovely cake, fast service!</review>\npositive\nThank you so much! See you again soon." },
] as const;
export type PromptPartId = (typeof PROMPT_PARTS)[number]["id"];
/** Rough token estimate the lessons use: about 4 characters per token for English text. */
export const estimateTokens = (text: string) => Math.ceil(text.length / 4);

// ---------- structured outputs: check a model's JSON ----------
export const SENTIMENTS = ["positive", "neutral", "negative"];
const FIELDS: [string, "string" | "int"][] = [["city", "string"], ["drink", "string"], ["sentiment", "string"], ["rating", "int"]];
/** The same checks as the Python example: valid JSON, every field present with the right type, a known sentiment. */
export function checkOutput(text: string): string {
  let data: unknown;
  try { data = JSON.parse(text); } catch { return "not valid JSON"; }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return "not a JSON object";
  const d = data as Record<string, unknown>;
  for (const [key, kind] of FIELDS) {
    if (!(key in d)) return `missing ${key}`;
    const ok = kind === "int" ? Number.isInteger(d[key]) && typeof d[key] === "number" : typeof d[key] === "string";
    if (!ok) return `${key} should be ${kind === "int" ? "int" : "str"}`;
  }
  if (!SENTIMENTS.includes(d.sentiment as string)) return `unknown sentiment '${d.sentiment}'`;
  return "ok";
}
/** The cleanup step: drop code fences and anything outside the outermost {...}. */
export function cleanOutput(text: string) {
  const s = text.replace(/```(?:json)?/g, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  return a >= 0 && b > a ? s.slice(a, b + 1) : s.trim();
}

// ---------- calling an API: example prices ----------
/** Example prices in $ per million tokens (a large model at the time of writing). Check your provider's pricing page. */
export const PRICE = { input: 4, output: 20 };
export const costOf = (inputTokens: number, outputTokens: number, price = PRICE) => (inputTokens * price.input + outputTokens * price.output) / 1_000_000;

// ---------- search: TF-IDF vectors, as scikit-learn's TfidfVectorizer(stop_words="english") ----------
/** Words as scikit-learn finds them: lowercase runs of 2+ letters, digits or underscores (token_pattern \b\w\w+\b), minus stop words. */
export const tfidfWords = (text: string) => (text.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu) ?? []).filter((w) => !ENGLISH_STOP_WORDS.has(w));
export const FAQ_DOCS = FAQ.map((f) => `${f.title}. ${f.text}`);
/** Fit the index: smooth idf = ln((1 + n) / (1 + df)) + 1, raw counts × idf, then each vector scaled to length 1. */
export function fitTfidf(docs: string[]) {
  const n = docs.length, df = new Map<string, number>();
  const toks = docs.map(tfidfWords);
  for (const t of toks) for (const w of new Set(t)) df.set(w, (df.get(w) ?? 0) + 1);
  const idf = new Map([...df].map(([w, d]) => [w, Math.log((1 + n) / (1 + d)) + 1]));
  const vec = (words: string[]) => {
    const v = new Map<string, number>();
    for (const w of words) if (idf.has(w)) v.set(w, (v.get(w) ?? 0) + idf.get(w)!);
    const len = Math.hypot(...v.values());
    if (len > 0) for (const [w, x] of v) v.set(w, x / len);
    return v;
  };
  const vectors = toks.map(vec);
  return { vocab: idf.size, vectors, transform: (q: string) => vec(tfidfWords(q)) };
}
export const FAQ_INDEX = fitTfidf(FAQ_DOCS);
const dot = (a: Map<string, number>, b: Map<string, number>) => { let s = 0; for (const [w, x] of a) s += x * (b.get(w) ?? 0); return s; };
/** Cosine scores of a question against every help-center article, best first (ties keep the article order). */
export function searchFaq(question: string) {
  const q = FAQ_INDEX.transform(question);
  return FAQ.map((f, i) => ({ id: f.id, title: f.title, text: f.text, score: dot(q, FAQ_INDEX.vectors[i]), words: [...q.keys()].filter((w) => FAQ_INDEX.vectors[i].has(w)) }))
    .sort((a, b) => b.score - a.score);
}

// ---------- RAG: the prompt the lesson builds ----------
/** The same prompt as the Python build_prompt(), or null when no article scores at least `minScore` (scores rounded to 2 decimals, as in Python). */
export function buildRagPrompt(question: string, k = 2, minScore = 0.2) {
  const hits = searchFaq(question).slice(0, k).filter((h) => Math.round(h.score * 100) / 100 >= minScore);
  if (!hits.length) return null;
  const sources = hits.map((d) => `<doc id="${d.id}">${d.text}</doc>`).join("\n");
  return "Answer using only the documents below and cite the doc id in brackets. If they don't answer the question, say you don't know.\n\n" + `<documents>\n${sources}\n</documents>\n\nQuestion: ${question}`;
}

// ---------- fine-tuning vs RAG: the decision rule ----------
export interface TaskNeeds { factsChange: boolean; needsSources: boolean; fixedStyle: boolean; examples: number; highVolume: boolean }
/** The same rule as the Python recommend(). */
export function recommend(t: TaskNeeds) {
  let a = t.factsChange || t.needsSources ? "RAG" : t.fixedStyle && t.examples >= 500 ? "fine-tuning" : "prompting";
  if (a === "prompting" && t.highVolume && t.examples >= 500) a = "fine-tuning a smaller model";
  return a;
}

// ---------- evals: grading ----------
export const keywordPass = (keyword: string, answer: string) => answer.toLowerCase().includes(keyword.toLowerCase());

// ---------- safety: redaction and injection flags (the same patterns as the Python) ----------
export const PII_PATTERNS: [string, RegExp][] = [
  ["EMAIL", /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
  ["CARD", /\b\d(?:[ -]?\d){12,15}\b/g],
  ["PHONE", /\+?\d[\d -]{7,}\d/g],
];
export function redact(text: string) {
  const found: string[] = [];
  for (const [label, re] of PII_PATTERNS) text = text.replace(re, () => { found.push(label); return `[${label}]`; });
  return { text, found };
}
export const SUSPICIOUS = [
  /ignore (all )?(previous|prior|the above) instructions/,
  /disregard (the|all|any) (rules|instructions)/,
  /(developer|admin|god) mode/,
  /(print|reveal|show) (your|the) (system )?prompt/,
];
export const looksLikeInjection = (text: string) => SUSPICIOUS.some((re) => re.test(text.toLowerCase()));
