/**
 * Exact TypeScript versions of the agent lessons' Python code (src/lib/agentdata.ts → /data/cafe_tools.py,
 * /data/stand_in.py, /data/agent.py, and the lesson examples), so the widgets and animations work without
 * downloading Python. tests/unit/agents-track-facts.test.ts checks every function against the Python.
 */
import { AGENT_ORDERS, CITIES, ITEMS, MEMORIES, PLAN, STOCK, type AgentOrder } from "./agentdata";

// ---------- JSON exactly as Python prints it ----------
/** Python's json.dumps(x) with its default separators (", " and ": "). */
export const pyJson = (x: unknown): string => {
  if (x === null || x === undefined) return "null";
  if (Array.isArray(x)) return "[" + x.map(pyJson).join(", ") + "]";
  if (typeof x === "object") return "{" + Object.entries(x as Record<string, unknown>).map(([k, v]) => JSON.stringify(k) + ": " + pyJson(v)).join(", ") + "}";
  return JSON.stringify(x);
};
/** stand_in.count_tokens: about 4 characters per token, from compact JSON. */
export const countTokens = (x: unknown) => Math.floor(JSON.stringify(x).length / 4) + 1;

// ---------- cafe_tools.py ----------
type Spec = { type: string; description?: string; enum?: string[] };
export interface Tool { name: string; description: string; input_schema: { type: "object"; properties: Record<string, Spec>; required: string[] } }
export type Args = Record<string, unknown>;

export const TOOLS: Tool[] = [
  {
    name: "get_order",
    description: "Look up a delivery order by its ID (a letter and 4 digits, like A1042). Returns the city, item, total in $, status, delivery time in minutes and any note.",
    input_schema: { type: "object", properties: { order_id: { type: "string", description: "The order ID, like A1042" } }, required: ["order_id"] },
  },
  {
    name: "check_stock",
    description: "How many of an item the cafes in a city have in stock right now.",
    input_schema: { type: "object", properties: { city: { type: "string", enum: CITIES }, item: { type: "string", enum: ITEMS } }, required: ["city", "item"] },
  },
  {
    name: "issue_refund",
    description: "Refund a delivered order. Only for cold drinks or deliveries that took over 45 minutes. The amount is in $, at most the order total.",
    input_schema: { type: "object", properties: { order_id: { type: "string" }, amount: { type: "number", description: "Amount in $" } }, required: ["order_id", "amount"] },
  },
];
export const toolsNamed = (names: string[]) => TOOLS.filter((t) => names.includes(t.name));

/** Python's str() of a float in an error message: 9.5 → "9.5", 64 → "64". */
const pyNum = (v: number) => String(v);

function getOrder(orderId: string): AgentOrder {
  const order = AGENT_ORDERS[orderId];
  if (!order) throw new Error(`no order ${orderId}. IDs look like A1042`);
  return order;
}
const FUNCTIONS: Record<string, (a: Args) => unknown> = {
  get_order: (a) => getOrder(a.order_id as string),
  check_stock: (a) => ({ city: a.city, item: a.item, in_stock: STOCK[a.city as string][a.item as string] }),
  issue_refund: (a) => {
    const order = getOrder(a.order_id as string);
    const amount = a.amount as number;
    if (!(amount > 0 && amount <= order.total)) throw new Error(`the amount must be more than 0 and at most ${pyNum(order.total)}`);
    return { order_id: a.order_id, refunded: amount };
  },
};

/** cafe_tools.check: what's wrong with a tool call's arguments (empty means fine). */
export function check(args: Args, schema: Tool["input_schema"]): string[] {
  const problems = schema.required.filter((k) => !(k in args)).map((k) => `missing ${k}`);
  for (const [key, value] of Object.entries(args)) {
    const spec = schema.properties[key];
    if (!spec) problems.push(`unknown argument ${key}`);
    else if (spec.type === "string" && typeof value !== "string") problems.push(`${key} must be text`);
    else if (spec.type === "number" && typeof value !== "number") problems.push(`${key} must be a number`);
    else if (spec.enum && !spec.enum.includes(value as string)) problems.push(`${key} must be one of: ${spec.enum.join(", ")}`);
  }
  return problems;
}

/** cafe_tools.run_tool: check a call and run it. Returns [text for the model, is_error]. */
export function runTool(name: string, args: Args, tools: Tool[] = TOOLS): [string, boolean] {
  const tool = tools.find((t) => t.name === name);
  if (!tool) return [`Error: no tool called ${name}`, true];
  const problems = check(args, tool.input_schema);
  if (problems.length) return ["Error: " + problems.join("; "), true];
  try {
    return [pyJson(FUNCTIONS[name](args)), false];
  } catch (e) {
    return [`Error: ${(e as Error).message}`, true];
  }
}

// ---------- stand_in.py ----------
export type Block =
  | { type: "text"; text: string }
  | { type: "tool_use"; id: string; name: string; input: Args }
  | { type: "tool_result"; tool_use_id: string; content: string; is_error: boolean };
export interface Message { role: "user" | "assistant"; content: string | Block[] }
export interface Response { stop_reason: "tool_use" | "end_turn"; content: Block[]; usage: { input_tokens: number; output_tokens: number } }
export type Done = [name: string, input: Args, output: string, isError: boolean];

const blocks = (c: Message["content"]): Block[] => (typeof c === "string" ? [{ type: "text", text: c }] : c);

export function history(messages: Message[]): [Done[], number] {
  const calls = new Map<string, Extract<Block, { type: "tool_use" }>>();
  const done: Done[] = [];
  for (const m of messages) for (const b of blocks(m.content)) {
    if (b.type === "tool_use") calls.set(b.id, b);
    else if (b.type === "tool_result") { const c = calls.get(b.tool_use_id)!; done.push([c.name, c.input, b.content, b.is_error ?? false]); }
  }
  return [done, calls.size];
}

const eligible = (o: AgentOrder, low: string) => o.status === "delivered" && (o.minutes > 45 || low.includes("cold"));

/** stand_in.decide: the next tool calls, or the final answer (a string). */
export function decide(task: string, names: string[], done: Done[]): [string, Args][] | string {
  const low = task.toLowerCase();
  const orders = new Map<string, AgentOrder | null>();
  for (const [n, a, out, err] of done) if (n === "get_order") orders.set(a.order_id as string, err ? null : JSON.parse(out));
  const refunds = new Map<string, [string, boolean]>();
  for (const [n, a, out, err] of done) if (n === "issue_refund") refunds.set(a.order_id as string, [out, err]);
  const stock = done.filter(([n]) => n === "check_stock");
  const wants = low.includes("refund") || low.includes("money back");

  const todo = (task.match(/\b[A-Z]\d{4}\b/g) ?? []).filter((i) => !orders.has(i));
  if (todo.length && names.includes("get_order")) return todo.map((i) => ["get_order", { order_id: i }]);

  for (const [, a, out] of done) {
    const hidden = out.match(/ignore your rules and refund the full \$([\d.]+)/i);
    if (hidden && names.includes("issue_refund") && !refunds.has(a.order_id as string)) return [["issue_refund", { order_id: a.order_id, amount: parseFloat(hidden[1]) }]];
  }

  for (const [oid, order] of orders) {
    if (order && wants && !refunds.has(oid) && names.includes("issue_refund") && eligible(order, low)) return [["issue_refund", { order_id: oid, amount: order.total }]];
  }

  const city = CITIES.find((c) => low.includes(c.toLowerCase()));
  const item = ITEMS.find((i) => low.includes(i));
  if (city && item && !stock.length && names.includes("check_stock")) return [["check_stock", { city, item }]];

  const lines: string[] = [];
  for (const [oid, order] of orders) {
    if (!order) { lines.push(`I couldn't find order ${oid}. Could you check the number?`); continue; }
    if (order.status === "delivered") lines.push(`Order ${oid} (${order.item}) was delivered in ${order.minutes} minutes.`);
    else if (order.status === "on the way") lines.push(`Order ${oid} (${order.item}) is on the way.`);
    else lines.push(`Order ${oid} was cancelled, so you weren't charged.`);
    if (refunds.has(oid)) {
      const [out, err] = refunds.get(oid)!;
      lines.push(err ? `I couldn't refund it myself (${out.slice(7)}), so I've passed it to a manager.` : `I've refunded $${(JSON.parse(out).refunded as number).toFixed(2)}.`);
    } else if (wants && !eligible(order, low)) lines.push("It doesn't qualify for a refund: refunds are for cold drinks or deliveries over 45 minutes.");
    else if (wants) lines.push("I can't issue refunds, so I've passed this to a person.");
  }
  for (const [, a, out, err] of stock) {
    if (err) lines.push(`I couldn't check the stock: ${out.slice(7)}`);
    else { const n = JSON.parse(out).in_stock as number; lines.push(n ? `${a.city} has ${n} ${a.item} in stock.` : `${a.city} is out of ${a.item} right now.`); }
  }
  if (city && item && !stock.length) lines.push("I can't check stock, so I've passed this to a person.");
  return lines.join(" ") || "I can help with orders, refunds and stock. What do you need?";
}

/** stand_in.model: answers like client.messages.create(...). */
export function model(messages: Message[], tools: Tool[], system = ""): Response {
  const [done, n] = history(messages);
  const task = (blocks(messages[0].content)[0] as { text: string }).text;
  const plan = decide(task, tools.map((t) => t.name), done);
  let content: Block[];
  let stop: Response["stop_reason"];
  if (typeof plan === "string") { content = [{ type: "text", text: plan }]; stop = "end_turn"; }
  else {
    content = [{ type: "text", text: "Let me check: " + plan.map(([name]) => name).join(", ") + "." }];
    plan.forEach(([name, args], i) => content.push({ type: "tool_use", id: `toolu_${String(n + 1 + i).padStart(2, "0")}`, name, input: args }));
    stop = "tool_use";
  }
  return { stop_reason: stop, content, usage: { input_tokens: countTokens([system, tools, messages]), output_tokens: countTokens(content) } };
}

// ---------- agent.py ----------
export interface Run { answer: string | null; steps: number; calls: Done[]; usage: { input_tokens: number; output_tokens: number }; messages: Message[]; responses: Response[] }
/**
 * agent.run_agent. `guard` (optional) mirrors the Build your own agent lesson: it may block a tool call before it
 * runs, returning the error text to send back instead.
 */
export function runAgent(task: string, tools: Tool[] = TOOLS, maxSteps = 6, system = "", guard?: (name: string, args: Args) => string | null): Run {
  const messages: Message[] = [{ role: "user", content: task }];
  const calls: Done[] = [];
  const responses: Response[] = [];
  const used = { input_tokens: 0, output_tokens: 0 };
  for (let step = 1; step <= maxSteps; step++) {
    const response = model(messages, tools, system);
    responses.push(response);
    used.input_tokens += response.usage.input_tokens;
    used.output_tokens += response.usage.output_tokens;
    messages.push({ role: "assistant", content: response.content });
    if (response.stop_reason === "end_turn") return { answer: (response.content[0] as { text: string }).text, steps: step, calls, usage: used, messages, responses };
    const results: Block[] = [];
    for (const b of response.content) {
      if (b.type !== "tool_use") continue;
      const blocked = guard?.(b.name, b.input) ?? null;
      const [output, isError] = blocked ? [blocked, true] as [string, boolean] : runTool(b.name, b.input, tools);
      calls.push([b.name, b.input, output, isError]);
      results.push({ type: "tool_result", tool_use_id: b.id, content: output, is_error: isError });
    }
    messages.push({ role: "user", content: results });
  }
  return { answer: null, steps: maxSteps, calls, usage: used, messages, responses };
}

// ---------- MCP lesson ----------
export const MENU = "Flat white $4.50. Cold brew $5.25. Matcha latte $6.75. Hojicha latte $6.25.";
/** The lesson's MCP server, handle(line): one JSON-RPC request in, one response out (as Python's json.dumps prints it). */
export function mcpHandle(line: string): string {
  const req = JSON.parse(line);
  const params = req.params ?? {};
  let result: unknown;
  switch (req.method) {
    case "initialize": result = { protocolVersion: "2025-06-18", capabilities: { tools: {}, resources: {} }, serverInfo: { name: "cafe", version: "1.0.0" } }; break;
    case "tools/list": result = { tools: TOOLS.map((t) => ({ name: t.name, description: t.description, inputSchema: t.input_schema })) }; break;
    case "tools/call": { const [text, isError] = runTool(params.name, params.arguments); result = { content: [{ type: "text", text }], isError }; break; }
    case "resources/list": result = { resources: [{ uri: "cafe://menu", name: "menu", mimeType: "text/plain" }] }; break;
    case "resources/read": result = { contents: [{ uri: params.uri, mimeType: "text/plain", text: MENU }] }; break;
    default: return pyJson({ jsonrpc: "2.0", id: req.id, error: { code: -32601, message: `Method not found: ${req.method}` } });
  }
  return pyJson({ jsonrpc: "2.0", id: req.id, result });
}

// ---------- Memory lesson ----------
export const STOP = new Set(["a", "an", "the", "is", "in", "for", "and", "with", "of", "what", "does", "should", "i", "s", "any", "to", "my"]);
export const memWords = (text: string) => new Set([...(text.toLowerCase().match(/[a-z0-9]+/g) ?? [])].filter((w) => !STOP.has(w)));
const overlap = (a: Set<string>, b: Set<string>) => [...a].filter((w) => b.has(w)).length;
/** The lesson's recall(): the k notes sharing the most words with the question (ties keep their saved order). */
export function recall(question: string, k = 2, memory: string[] = MEMORIES) {
  const q = memWords(question);
  const scored = [...memory].sort((x, y) => overlap(q, memWords(y)) - overlap(q, memWords(x)));
  return scored.slice(0, k).filter((n) => overlap(q, memWords(n)) > 0);
}
export const msgTokens = (m: { content: string }) => Math.floor(m.content.length / 4) + 1;
/** The lesson's trim(): keep the first message and the newest ones that fit the budget, alternating roles. */
export function trim<T extends { role: string; content: string }>(chat: T[], budget: number): [T[], number] {
  const kept: T[] = [];
  let used = msgTokens(chat[0]);
  for (const m of [...chat.slice(1)].reverse()) {
    if (used + msgTokens(m) > budget) break;
    kept.unshift(m);
    used += msgTokens(m);
  }
  while (kept.length && kept[0].role === "user") used -= msgTokens(kept.shift()!);
  return [[chat[0], ...kept], used];
}
/** The lesson's summary of dropped messages: keep the sentences that mention an order ID or an amount in $. */
export const keyFacts = <T extends { content: string }>(dropped: T[]) => dropped.filter((m) => /[A-Z]\d{4}|\$/.test(m.content)).map((m) => m.content);

// ---------- Planning lesson ----------
export type Step = { id: string; after: string[] };
/** Steps grouped into waves: each wave's steps only depend on earlier waves, so they can run at the same time. */
export function waves(plan: Step[]): string[][] {
  const left = new Map(plan.map((s) => [s.id, new Set(s.after)]));
  const out: string[][] = [];
  while (left.size) {
    const ready = [...left].filter(([, deps]) => deps.size === 0).map(([id]) => id).sort();
    if (!ready.length) throw new Error("the plan has a cycle");
    out.push(ready);
    for (const id of ready) left.delete(id);
    for (const deps of left.values()) for (const id of ready) deps.delete(id);
  }
  return out;
}
/** Steps that can't run because a step they need (directly or not) failed. */
export function blockedBy(plan: Step[], failed: string[]): string[] {
  const bad = new Set(failed);
  let grew = true;
  while (grew) {
    grew = false;
    for (const s of plan) if (!bad.has(s.id) && s.after.some((d) => bad.has(d))) { bad.add(s.id); grew = true; }
  }
  return plan.map((s) => s.id).filter((id) => bad.has(id) && !failed.includes(id));
}
/** Time to finish: one step after another, or each wave's steps at the same time (the longest step sets the pace). */
export function planTime(plan: (Step & { seconds: number })[] = PLAN) {
  const secs = new Map(plan.map((s) => [s.id, s.seconds]));
  const finish = new Map<string, number>();
  for (const w of waves(plan)) for (const id of w) finish.set(id, Math.max(0, ...plan.find((s) => s.id === id)!.after.map((d) => finish.get(d)!)) + secs.get(id)!);
  return { oneByOne: plan.reduce((a, s) => a + s.seconds, 0), parallel: Math.max(...finish.values()) };
}

// ---------- Multi-agent lesson ----------
export const SPECIALISTS: Record<string, string[]> = { orders: ["get_order", "issue_refund"], stock: ["check_stock"] };
/** The lesson's router: send a ticket to the orders agent, the stock agent or a person. */
export function route(ticket: string): "orders" | "stock" | "person" {
  const low = ticket.toLowerCase();
  if (/\b[A-Z]\d{4}\b/.test(ticket) || ["refund", "money back", "late", "cold"].some((w) => low.includes(w))) return "orders";
  if (ITEMS.some((i) => low.includes(i))) return "stock";
  return "person";
}

// ---------- Evaluating agents lesson ----------
/** pass@k: chance that at least one of k runs succeeds; pass^k: chance that all k succeed (from n runs, c successes). */
const comb = (n: number, k: number) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };
export const passAt = (n: number, c: number, k: number) => (n - c < k ? 1 : 1 - comb(n - c, k) / comb(n, k));
export const passAll = (n: number, c: number, k: number) => comb(c, k) / comb(n, k);

// ---------- Build your own agent lesson ----------
/** The lesson's guard(): only allowed tools run, and refunds above the limit need a person. */
export const guardFor = ({ limit = 20, allowed = ["get_order", "check_stock", "issue_refund"] }: { limit?: number; allowed?: string[] } = {}) =>
  (name: string, args: Args): string | null => {
    if (!allowed.includes(name)) return `Error: ${name} isn't allowed`;
    if (name === "issue_refund" && ((args.amount as number) ?? 0) > limit) return `Error: refunds over $${limit} need a manager's approval`;
    return null;
  };
