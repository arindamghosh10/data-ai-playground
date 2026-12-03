/**
 * Step data for the LLMs & GenAI animations. Numbers come from src/lib/llmlab.ts (exact TypeScript versions of
 * the Python examples) or from the real Python outputs via LLMF; tests/unit/llm-track-facts.test.ts checks them.
 */
type AnimRow = AnimStep["tables"][number]["rows"][number];
import type { AnimStep } from "../../components/animations/StepAnimation";
import { CORPUS_TEXT, EVAL_ROWS, FAQ, RAW_OUTPUTS, SAVED_RESPONSE, SUPPORT_REPLIES, TICKETS, USAGE_LOG } from "../../lib/llmdata";
import { checkOutput, cleanOutput, costOf, estimateTokens, FAQ_INDEX, keywordPass, looksLikeInjection, MERGES, nextWords, PROMPT_PARTS, recommend, redact, searchFaq, splitWords, tokensOf } from "../../lib/llmlab";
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

// ---------- Embeddings & vector search ----------
const SEARCH_Q = "My delivery drink arrived cold";
const coldVec = [...FAQ_INDEX.vectors[FAQ.findIndex((f) => f.id === "cold-drink")]].sort((a, b) => b[1] - a[1]).slice(0, 4);
const qVec = [...FAQ_INDEX.transform(SEARCH_Q)].sort((a, b) => b[1] - a[1]);
export const searchSteps: AnimStep[] = [
  { caption: `Every article becomes a vector: one weight per word in the vocabulary (${LLMF.vocab} words here). Words that are rare across articles but frequent in this one weigh most.`, tables: [{ title: "“A drink arrived cold or wrong”", columns: ["word", "weight"], hotCols: [1], rows: coldVec.map(([w, x]) => ({ id: w, cells: [w, r(x)] })) }] },
  { caption: "The question is turned into a vector the same way. Common words like “my” are dropped.", tables: [{ title: `“${SEARCH_Q}”`, columns: ["word", "weight"], hotCols: [1], rows: qVec.map(([w, x]) => ({ id: w, cells: [w, r(x)], state: "new" as const })) }] },
  { caption: "Cosine similarity scores the question against every article: 1 = same direction, 0 = nothing in common. The best scores win.", tables: [{ title: "top articles", columns: ["article", "score"], hotCols: [1], rows: searchFaq(SEARCH_Q).slice(0, 4).map((h, i) => ({ id: h.id, cells: [h.title, r(h.score)], state: i === 0 ? ("hit" as const) : undefined })) }] },
  { caption: "But word vectors only match shared words. “I want my money back” shares none with the refunds article, so it scores 0.", tables: [{ title: "“I want my money back”", columns: ["article", "score"], rows: [{ id: "r", cells: ["Refunds", r(searchFaq("I want my money back").find((h) => h.id === "refunds")!.score)], state: "out" }] }] },
  { caption: "Embedding models fix that: a neural network turns text into a vector of meaning, so “money back” lands near “refund”. A vector database stores millions of them and finds the nearest fast.", tables: [{ title: "real search", columns: ["step", "tool"], rows: [["embed every chunk", "embedding model"], ["store vectors", "vector database"], ["embed the question", "same model"], ["find nearest", "cosine similarity"]].map(([a, b], i) => ({ id: i, cells: [a, b], state: "new" as const })) }] },
];

// ---------- RAG ----------
const RAG_Q = "My delivery came cold, what can you do?";
const ragHits = searchFaq(RAG_Q).slice(0, 2);
export const ragSteps: AnimStep[] = [
  { caption: "A customer asks a question the model can't know the answer to: it depends on Maya's own policies.", tables: [{ title: "the question", columns: ["from", "text"], rows: [{ id: "q", cells: ["customer", RAG_Q] }] }] },
  { caption: "Retrieve: search the help center and keep the best matches above a minimum score.", tables: [{ title: "retrieved", columns: ["article", "score"], hotCols: [1], rows: ragHits.map((h) => ({ id: h.id, cells: [h.id, r(h.score)], state: "hit" as const })) }] },
  { caption: "Augment: put the articles into the prompt, each tagged with its id, with rules to use only them and to cite them.", tables: [{ title: "the prompt", columns: ["part", "contains"], rows: [["rules", "only these documents; cite ids"], ["documents", ragHits.map((h) => h.id).join(", ")], ["question", "at the end"]].map(([a, b]) => ({ id: a, cells: [a, b], state: "new" as const })) }] },
  { caption: "Generate: the model answers from the articles and cites them. Your code checks that every cited id was one you sent.", tables: [{ title: "a grounded answer", columns: ["answer", "cites"], rows: [{ id: "a", cells: ["We've added a free drink to your loyalty account.", "cold-drink ✓"], state: "hit" }] }] },
  { caption: "When nothing matches well, don't call the model at all. A clear “I don't know” beats a confident made-up answer.", tables: [{ title: "“Do you sell bicycles?”", columns: ["best score", "action"], rows: [{ id: "b", cells: [r(searchFaq("Do you sell bicycles?")[0].score), "say “I don't know”"], state: "out" }] }] },
];

// ---------- Fine-tuning vs RAG ----------
export const finetuneSteps: AnimStep[] = [
  { caption: "Three ways to change what a model does. They solve different problems, and they combine.", tables: [{ title: "options", columns: ["approach", "changes"], rows: [["prompting", "instructions per call"], ["RAG", "the knowledge it sees"], ["fine-tuning", "its habits: style, format"]].map(([a, b]) => ({ id: a, cells: [a, b] })) }] },
  { caption: `Fine-tuning learns from examples. Maya has 12 support conversations: ${LLMF.nTrain} for training, ${LLMF.nValid} held back to check the result.`, tables: [{ title: "the data", columns: ["set", "examples"], rows: [{ id: "t", cells: ["training", LLMF.nTrain], state: "new" }, { id: "v", cells: ["validation", LLMF.nValid], state: "new" }] }] },
  { caption: "Each example is a short conversation ending with the ideal answer, written as one JSON line.", tables: [{ title: "one example", columns: ["role", "content"], rows: [["system", "friendly support assistant…"], ["user", SUPPORT_REPLIES[0].question], ["assistant", SUPPORT_REPLIES[0].reply.slice(0, 30) + "…"]].map(([a, b]) => ({ id: a, cells: [a, b] })) }] },
  { caption: `Training is billed per token per pass. 2,000 examples × 300 tokens × 3 passes is about $${LLMF.ftCost} at an example price. Collecting good examples is the real cost.`, tables: [{ title: "a realistic job", columns: ["item", "value"], rows: [["examples", "2,000"], ["passes (epochs)", "3"], ["cost", `$${LLMF.ftCost}`]].map(([a, b], i) => ({ id: a, cells: [a, b], state: i === 2 ? ("hit" as const) : undefined })) }] },
  { caption: "The rule of thumb: facts that change or need sources → RAG. A fixed style with many examples → fine-tuning. Otherwise, a good prompt.", tables: [{ title: "which one?", columns: ["task", "approach"], rows: ([["latest menu", { factsChange: true, needsSources: false, fixedStyle: false, examples: 0, highVolume: false }], ["house style", { factsChange: false, needsSources: false, fixedStyle: true, examples: 2000, highVolume: false }], ["a few emails", { factsChange: false, needsSources: false, fixedStyle: false, examples: 0, highVolume: false }]] as const).map(([a, t]) => ({ id: a, cells: [a, recommend(t)], state: "new" as const })) }] },
];

// ---------- Evaluating LLMs ----------
const evalRows = EVAL_ROWS.map((e) => ({ ...e, p1: keywordPass(e.keyword, e.v1), p2: keywordPass(e.keyword, e.v2) }));
const mark = (b: boolean) => (b ? "✓" : "✗");
export const evalsSteps: AnimStep[] = [
  { caption: "An eval is a fixed set of test questions with a way to grade the answers. Here: 12 questions, and the keyword a correct answer must contain.", tables: [{ title: "test set (first 4)", columns: ["#", "must mention"], rows: evalRows.slice(0, 4).map((e) => ({ id: e.id, cells: [e.id, e.keyword] })) }] },
  { caption: `Run prompt v1 on every question and grade it: ${Math.round(Number(LLMF.passV1) * 100)}% pass.`, tables: [{ title: "v1", columns: ["#", "v1"], rows: evalRows.map((e) => ({ id: e.id, cells: [e.id, mark(e.p1)], state: e.p1 ? undefined : ("out" as const) })) }] },
  { caption: `Run v2, the new prompt, on the same questions: ${Math.round(Number(LLMF.passV2) * 100)}% pass. Better on average…`, tables: [{ title: "v1 vs v2", columns: ["#", "v1", "v2"], rows: evalRows.map((e) => ({ id: e.id, cells: [e.id, mark(e.p1), mark(e.p2)], state: e.p2 && !e.p1 ? ("hit" as const) : undefined })) }] },
  { caption: "…but two questions that used to pass now fail. These regressions are what users notice first. Fix them before shipping.", tables: [{ title: "regressions", columns: ["#", "v2 answer"], rows: evalRows.filter((e) => e.p1 && !e.p2).map((e) => ({ id: e.id, cells: [e.id, e.v2], state: "out" as const })) }] },
  { caption: `With only 12 questions the gain is uncertain: the 95% interval runs from ${LLMF.ciLow} to ${LLMF.ciHigh}. Grow the test set from real questions and failures.`, tables: [{ title: "v2 − v1 pass rate", columns: ["measure", "value"], rows: [{ id: "d", cells: ["difference", LLMF.evalDiff] }, { id: "l", cells: ["95% interval", `${LLMF.ciLow} to ${LLMF.ciHigh}`], state: "out" }] }] },
];

// ---------- Cost & speed ----------
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), m = s.length / 2; return s.length % 2 ? s[Math.floor(m)] : (s[m - 1] + s[m]) / 2; };
export const P50 = Object.fromEntries(["summaries", "support", "tagging"].map((f) => [f, median(USAGE_LOG.filter((u) => u.feature === f).map((u) => u.total_ms))]));
const oneSupport = USAGE_LOG.find((u) => u.feature === "support")!;
export const costSteps: AnimStep[] = [
  { caption: "One support call: input tokens (most read from the prompt cache at a tenth of the price) and output tokens, at example prices.", tables: [{ title: `call ${oneSupport.call}`, columns: ["part", "tokens"], rows: [["input (fresh)", oneSupport.input_tokens - oneSupport.cached_tokens], ["input (cached)", oneSupport.cached_tokens], ["output", oneSupport.output_tokens]].map(([a, b]) => ({ id: String(a), cells: [a, b] })) }] },
  { caption: `Add up a whole day of calls by feature: $${LLMF.dayCost} a day, about $${LLMF.monthCost} a month. A few long summaries cost the most.`, tables: [{ title: "cost per day", columns: ["feature", "$"], hotCols: [1], rows: [["summaries", LLMF.summariesCost], ["support", LLMF.supportCache], ["tagging", LLMF.tagLarge]].map(([a, b]) => ({ id: a, cells: [a, b], state: a === "summaries" ? ("out" as const) : undefined })) }] },
  { caption: "Three levers cut the bill without hurting quality: cache shared prompts, batch what isn't urgent, use a smaller model for simple tasks.", tables: [{ title: "savings per day", columns: ["lever", "before", "after"], rows: [["caching (support)", LLMF.supportNoCache, LLMF.supportCache], ["batch (summaries)", "1.47", LLMF.batched], ["small model (tags)", LLMF.tagLarge, LLMF.tagSmall]].map(([a, b, c]) => ({ id: a, cells: [a, `$${b}`, `$${c}`], state: "hit" as const })) }] },
  { caption: "Speed: total time = time to the first token + output tokens ÷ tokens per second. Long answers are slow answers.", tables: [{ title: "typical (median) time", columns: ["feature", "seconds"], hotCols: [1], rows: Object.entries(P50).map(([f, ms]) => ({ id: f, cells: [f, r(ms / 1000, 1)] })) }] },
  { caption: `Look at the slow tail, not only the average: 1 support call in 20 takes over ${r(Number(LLMF.supportP95) / 1000, 1)} seconds. Stream the answer so people see text right away.`, tables: [{ title: "support calls", columns: ["measure", "seconds"], rows: [{ id: "50", cells: ["median (p50)", r(P50.support / 1000, 1)] }, { id: "95", cells: ["p95", r(Number(LLMF.supportP95) / 1000, 1)], state: "out" }] }] },
];

// ---------- Safety & guardrails ----------
export const safetySteps: AnimStep[] = [
  { caption: "No single check makes an AI feature safe. Use layers: clean the input, limit what the model can do, and check the output.", tables: [{ title: "layers", columns: ["layer", "stops"], rows: [["redact input", "leaking personal data"], ["flag injection", "takeover attempts"], ["allow-list actions", "costly mistakes"], ["check output", "bad promises, bad links"]].map(([a, b]) => ({ id: a, cells: [a, b] })) }] },
  { caption: "Redact personal data the model doesn't need before it reaches the model or your logs.", tables: [{ title: "before → after", columns: ["ticket"], rows: TICKETS.slice(0, 2).map((t, i) => ({ id: i, cells: [redact(t).text], state: "new" as const })) }] },
  { caption: `Flag messages that try to give the model new instructions: ${LLMF.flagged} of 8 tickets here. Send them to a person.`, tables: [{ title: "flagged", columns: ["ticket"], rows: TICKETS.filter(looksLikeInjection).map((t, i) => ({ id: i, cells: [t.length > 40 ? t.slice(0, 38) + "…" : t], state: "out" as const })) }] },
  { caption: "Limit actions: code decides what the model may do, and up to what amount. A fooled model can then only do small things.", tables: [{ title: "allow-list", columns: ["action", "limit"], rows: [["free drink", "1"], ["refund", "$20"], ["anything else", "refused"]].map(([a, b]) => ({ id: a, cells: [a, b] })) }] },
  { caption: "Check every answer before it's sent: amounts, links and personal data. Then log what happened, so you can review and improve.", tables: [{ title: "output checks", columns: ["reply", "verdict"], rows: [{ id: 1, cells: ["…a free drink…", "send"], state: "hit" }, { id: 2, cells: ["refund $500 today!", "to a human"], state: "out" }] }] },
];
