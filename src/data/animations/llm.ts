/**
 * Step data for the LLMs & GenAI animations. Numbers come from src/lib/llmlab.ts (exact TypeScript versions of
 * the Python examples) or from the real Python outputs via LLMF; tests/unit/llm-track-facts.test.ts checks them.
 */
type AnimRow = AnimStep["tables"][number]["rows"][number];
import type { AnimStep } from "../../components/animations/StepAnimation";
import { CORPUS_TEXT, RAW_OUTPUTS, SAVED_RESPONSE } from "../../lib/llmdata";
import { checkOutput, cleanOutput, costOf, estimateTokens, MERGES, nextWords, PROMPT_PARTS, splitWords, tokensOf } from "../../lib/llmlab";
import { LLMF } from "../llm";

const r = (v: number, d = 2) => String(Math.round(v * 10 ** d) / 10 ** d);

// ---------- Tokens: byte-pair encoding, step by step ----------
/** The most frequent neighboring letter pairs in the café text before any merge (what the first merge picks from). */
export const firstPairs = (() => {
  const counts = new Map<string, number>();
  for (const w of splitWords(CORPUS_TEXT)) for (let i = 0; i + 1 < w.length; i++) counts.set(w[i] + w[i + 1], (counts.get(w[i] + w[i + 1]) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 4);
})();

export const SENTENCE = "The strawberry latte was perfect.";
export const sentenceTokens = tokensOf(SENTENCE);
const WHOLE = new Set(splitWords(SENTENCE).filter((w) => /[a-z]/.test(w)));
/** A token's ID: its position in the vocabulary (the single characters of the text, then each merge in order). */
const VOCAB = [...[...new Set(CORPUS_TEXT.replace(/\s/g, "").toLowerCase())].sort(), ...MERGES.map(([a, b]) => a + b)];
export const tokenId = (tok: string) => VOCAB.indexOf(tok);

export const tokensSteps: AnimStep[] = [
  { caption: "A model can't read letters. Text is cut into tokens, and each token becomes a number. A tokenizer learns those pieces from text. It starts with every word spelled out letter by letter.", tables: [{ title: "start: single letters", columns: ["word", "pieces"], rows: ["latte", "the", "strawberry"].map((w) => ({ id: w, cells: [w, [...w].join(" · ")] })) }] },
  { caption: "Count every pair of neighboring letters in all 30 café sentences. The most frequent pair becomes a new token.", tables: [{ title: "most common pairs", columns: ["pair", "count"], hotCols: [1], rows: firstPairs.map(([p, n], i) => ({ id: p, cells: [`${p[0]} + ${p[1]}`, n], state: i === 0 ? ("hit" as const) : undefined })) }] },
  { caption: "Merge it everywhere, count again, merge again. Each merge makes a bigger piece. These are the first six: “t+h”, then “th+e” gives the whole word “the”.", tables: [{ title: "first merges", columns: ["merge", "new token"], rows: MERGES.slice(0, 6).map(([a, b], i) => ({ id: i, cells: [`${i + 1}. ${a} + ${b}`, a + b], state: "new" as const })) }] },
  { caption: `After 60 merges, common words are single tokens and rare ones are split. “${SENTENCE}” becomes ${LLMF.sentenceTokens} tokens.`, tables: [{ title: "the sentence as tokens", columns: ["token", "kind"], rows: sentenceTokens.map((t, i) => ({ id: i, cells: [t, WHOLE.has(t) ? "whole word" : /[a-z]/.test(t) ? "piece of a word" : "symbol"], state: WHOLE.has(t) ? ("hit" as const) : undefined })) }] },
  { caption: "Finally each token is replaced by its ID, its position in the vocabulary. The model only ever sees these numbers. Real vocabularies hold 50,000 to 200,000 tokens.", tables: [{ title: "what the model sees", columns: ["token", "ID"], hotCols: [1], rows: sentenceTokens.slice(0, 5).map((t, i) => ({ id: i, cells: [t, tokenId(t)], state: "new" as const })) }] },
];

// ---------- Attention inside an LLM: causal attention and the KV cache ----------
export const ATT_TOKENS = ["the", "latte", "was", "cold", "so", "i"];
const attTop = LLMF.attWeights.map((row, i) => {
  const j = row.slice(0, i + 1).reduce((b, v, k, a) => (v > a[b] ? k : b), 0);
  return { i, j, w: row[j] };
});
export const attentionSteps: AnimStep[] = [
  { caption: "An LLM reads tokens. Inside each layer, every token gets three vectors: a query (what am I looking for?), a key (what do I offer?) and a value (what do I pass on?).", tables: [{ title: "the input", columns: ["position", "token"], rows: ATT_TOKENS.map((t, i) => ({ id: i, cells: [i + 1, t] })) }] },
  { caption: "Each token scores the tokens before it (query · key) and softmax turns the scores into weights that add up to 1. Tokens after it are masked: an LLM can't look ahead.", tables: [{ title: `what “${ATT_TOKENS[3]}” may see`, columns: ["token", "weight"], hotCols: [1], rows: ATT_TOKENS.map((t, j) => ({ id: j, cells: [t, j <= 3 ? r(LLMF.attWeights[3]?.[j] ?? 0) : "masked"], state: j <= 3 ? ("new" as const) : ("dim" as const) })) }] },
  { caption: "Every token does this at once. Here is where each one looks most (random weights in our example; training makes them meaningful).", tables: [{ title: "strongest attention per token", columns: ["token", "looks most at", "weight"], hotCols: [2], rows: attTop.map(({ i, j, w }) => ({ id: i, cells: [ATT_TOKENS[i], ATT_TOKENS[j], r(w)] })) }] },
  { caption: "To write the next token, the model needs the keys and values of every earlier token. Saving them is the KV cache: each new token only computes its own row.", tables: [{ title: "generating 100 tokens after a 1,000-token prompt", columns: ["method", "scores computed"], rows: [{ id: "a", cells: ["no cache", LLMF.kvWithout], state: "out" }, { id: "b", cells: ["KV cache", LLMF.kvWith], state: "hit" }] }] },
  { caption: `About ${LLMF.kvRatio} times less work. But the cache must be kept in memory for the whole conversation, which is why long contexts cost more.`, tables: [{ title: "why long contexts are expensive", columns: ["tokens", "attention pairs"], rows: [1_000, 10_000, 100_000].map((n) => ({ id: n, cells: [n.toLocaleString("en-US"), (n * n).toLocaleString("en-US")], state: n === 100_000 ? ("out" as const) : undefined })) }] },
];

// ---------- How LLMs are trained: predict the next token ----------
const trainPairs = splitWords("the latte was hot and the cake was fresh.");
export const afterThe = nextWords("the").slice(0, 4);
export const afterWas = nextWords("was");
export const trainingSteps: AnimStep[] = [
  { caption: "Pre-training turns any text into a quiz: given the words so far, what comes next? Every position in every sentence is one question.", tables: [{ title: "one sentence, many questions", columns: ["so far", "next"], hotCols: [1], rows: trainPairs.slice(0, 5).map((_, i) => ({ id: i, cells: [trainPairs.slice(0, i + 1).join(" "), trainPairs[i + 1]], state: "new" as const })) }] },
  { caption: "Our tiny model just counts which word follows which in the café text. An LLM learns the same kind of probabilities, but from the whole context and trillions of tokens.", tables: [{ title: "after “the”", columns: ["next word", "probability"], hotCols: [1], rows: afterThe.map((w) => ({ id: w.word, cells: [w.word, r(w.p)] })) }] },
  { caption: "To write, it samples: picks a next word at random using those probabilities, adds it, and repeats. One token at a time.", tables: [{ title: "generated, one token at a time", columns: ["step", "text so far"], rows: [3, 6, 9, LLMF.storyLen].map((n, i) => ({ id: i, cells: [n, LLMF.story.split(" ").slice(0, n).join(" ")], state: "new" as const })) }] },
  { caption: "Temperature reshapes the probabilities. Low: the favorite wins more often. High: flatter, so more surprising words.", tables: [{ title: "after “was”: chance of “hot”", columns: ["temperature", "P(hot)"], hotCols: [1], rows: [0.5, 1, 2].map((t) => ({ id: t, cells: [t, r(nextWords("was", t)[0].p)] })) }] },
  { caption: "A pre-trained model only continues text. Two more stages turn it into an assistant: fine-tuning on example conversations, then learning from human preferences.", tables: [{ title: "three stages", columns: ["stage", "learns from"], rows: [{ id: 1, cells: ["pre-training", "huge amounts of text"] }, { id: 2, cells: ["instruction tuning", "example conversations"], state: "new" }, { id: 3, cells: ["preference tuning", "which answer people prefer"], state: "new" }] }] },
];

// ---------- Prompting: build a prompt piece by piece ----------
const partsSoFar = (n: number) => PROMPT_PARTS.slice(0, n).map((p) => p.text).join("\n\n");
export const promptingSteps: AnimStep[] = [1, 2, 3, 4, 5, 6].map((n) => {
  const p = PROMPT_PARTS[n - 1];
  const why: Record<string, string> = {
    role: "Start with a role: who the model is. It sets the tone and the knowledge to use.",
    task: "Then the task, in one clear sentence. Vague tasks get vague answers.",
    context: "Add context the model can't know: your policies, your products, your customers.",
    input: "Put the data inside tags, so the model can tell your instructions from the customer's text.",
    format: "Say exactly what the answer should look like, so your code can use it.",
    example: "An example shows the format and tone better than any rule. Each part costs a few tokens, but saves many bad answers.",
  };
  return { caption: why[p.id], tables: [{ title: "the prompt so far", columns: ["part", "≈ tokens"], hotCols: [1], rows: [...PROMPT_PARTS.slice(0, n).map((q, i): AnimRow => ({ id: q.id, cells: [q.label, estimateTokens(q.text)], state: i === n - 1 ? "new" : undefined })), { id: "total", cells: ["total", estimateTokens(partsSoFar(n))], state: "hit" }] }] };
});

// ---------- Calling an API: request and response ----------
const resp = SAVED_RESPONSE;
export const apiSteps: AnimStep[] = [
  { caption: "Your code sends a request over HTTPS with your API key. The body says which model, the most tokens it may write, optional system instructions, and the messages.", tables: [{ title: "request", columns: ["field", "value"], rows: [["model", "claude-opus-5-5"], ["max_tokens", "1000"], ["system", "support assistant…"], ["messages", "1 user message"]].map(([a, b]) => ({ id: a, cells: [a, b], state: "new" as const })) }] },
  { caption: "The model reads the tokens and writes its answer one token at a time, until it decides it's done or reaches max_tokens.", tables: [{ title: "generating", columns: ["step", "status"], rows: [{ id: 1, cells: ["read 412 input tokens", "done"] }, { id: 2, cells: ["write tokens one by one", "38 written"], state: "new" }, { id: 3, cells: ["stop", resp.stop_reason], state: "hit" }] }] },
  { caption: "The response is JSON. The answer is a list of content blocks; stop_reason says why it ended; usage counts the tokens.", tables: [{ title: "response", columns: ["field", "value"], rows: [["content[0].type", "text"], ["stop_reason", resp.stop_reason], ["usage.input_tokens", String(resp.usage.input_tokens)], ["usage.output_tokens", String(resp.usage.output_tokens)]].map(([a, b]) => ({ id: a, cells: [a, b] })) }] },
  { caption: `You pay per token, and output tokens cost more. At example prices of $4 and $20 per million, this call costs $${LLMF.apiCost}.`, tables: [{ title: "cost of one call", columns: ["part", "$"], hotCols: [1], rows: [{ id: "i", cells: ["412 input × $4/M", r(costOf(412, 0), 6)] }, { id: "o", cells: ["38 output × $20/M", r(costOf(0, 38), 6)] }, { id: "t", cells: ["total", LLMF.apiCost], state: "hit" }] }] },
  { caption: "The API remembers nothing. Each turn of a chat sends the whole history again, so input tokens grow with every turn.", tables: [{ title: "a growing conversation", columns: ["turn", "messages sent"], rows: [1, 2, 3].map((n) => ({ id: n, cells: [n, 2 * n - 1], state: n === 3 ? ("new" as const) : undefined })) }] },
];

// ---------- Structured outputs: check every answer ----------
const short = (s: string) => (s.length > 34 ? s.slice(0, 32) + "…" : s).replace(/\n/g, " ");
export const structuredSteps: AnimStep[] = [
  { caption: "We asked a model for JSON with city, drink, sentiment and rating. These are eight answers it might give. Code will use them, so each must be checked.", tables: [{ title: "raw answers", columns: ["#", "starts with"], rows: RAW_OUTPUTS.map((t, i) => ({ id: i, cells: [i + 1, short(t)] })) }] },
  { caption: "Check 1: is it JSON at all? Code fences, a chatty sentence or single quotes all break the parser.", tables: [{ title: "parse", columns: ["#", "result"], rows: RAW_OUTPUTS.map((t, i) => ({ id: i, cells: [i + 1, checkOutput(t) === "not valid JSON" ? "not valid JSON" : "parsed"], state: checkOutput(t) === "not valid JSON" ? ("out" as const) : undefined })) }] },
  { caption: "Checks 2 to 4: every field present, with the right type, and only labels we allow.", tables: [{ title: "full check", columns: ["#", "verdict"], rows: RAW_OUTPUTS.map((t, i) => ({ id: i, cells: [i + 1, checkOutput(t)], state: checkOutput(t) === "ok" ? ("hit" as const) : ("out" as const) })) }] },
  { caption: "Cleaning up the wrapping (fences, extra text) rescues some answers. Wrong values still fail, as they should.", tables: [{ title: "after cleanup", columns: ["#", "verdict"], rows: RAW_OUTPUTS.map((t, i) => ({ id: i, cells: [i + 1, checkOutput(cleanOutput(t))], state: checkOutput(cleanOutput(t)) === "ok" ? ("hit" as const) : ("out" as const) })) }] },
  { caption: `Raw: ${LLMF.usable} of 8 usable. Cleaned: ${LLMF.usableAfterClean} of 8. With structured outputs, the API makes the model follow a schema, so every answer parses.`, tables: [{ title: "usable answers", columns: ["approach", "usable"], rows: [{ id: "a", cells: ["raw text", `${LLMF.usable} of 8`], state: "out" }, { id: "b", cells: ["cleaned", `${LLMF.usableAfterClean} of 8`] }, { id: "c", cells: ["structured outputs", "matches the schema"], state: "hit" }] }] },
];
