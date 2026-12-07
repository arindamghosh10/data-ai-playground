/**
 * Step data for the AI agents animations. Runs come from src/lib/agentlab.ts (exact TypeScript versions of the
 * Python modules) or from the real Python outputs via AGENTF; tests/unit/agents-track-facts.test.ts checks them.
 */
import type { AnimStep } from "../../components/animations/StepAnimation";
import { AGENT_TESTS, AGENT_TRIALS, CHAT, PLAN, ROUTER_TICKETS } from "../../lib/agentdata";
import { blockedBy, guardFor, msgTokens, passAll, passAt, recall, route, runAgent, runTool, SPECIALISTS, toolsNamed, trim, waves, type Done } from "../../lib/agentlab";
import { AGENTF } from "../agents";

const short = (s: string, n = 34) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const args = (a: Record<string, unknown>) => Object.values(a).join(", ");

// ---------- What is an agent? ----------
export const AGENT_TASK = "My order A1042 arrived cold. Can I get a refund?";
export const agentRun = runAgent(AGENT_TASK);
const [lookup, refund] = agentRun.calls;
const order = JSON.parse(lookup[2]);
export const agentSteps: AnimStep[] = [
  { caption: "A chatbot answers in one reply. A workflow follows steps you wrote in code. An agent lets the model choose the next step, again and again, until the job is done.", tables: [{ title: "who decides the steps?", columns: ["system", "decides"], rows: [{ id: "c", cells: ["chatbot", "no steps: one reply"] }, { id: "w", cells: ["workflow", "your code, fixed"] }, { id: "a", cells: ["agent", "the model, each step"], state: "hit" }] }] },
  { caption: `A customer writes: “${AGENT_TASK}” The model can't see orders, so it asks for a tool: get_order.`, tables: [{ title: "model call 1: a tool request", columns: ["tool", "input"], rows: [{ id: 1, cells: [lookup[0], args(lookup[1])], state: "new" }] }] },
  { caption: "Your code runs the tool and sends the result back. The model never touches the database itself.", tables: [{ title: "tool result", columns: ["field", "value"], hotCols: [1], rows: ["city", "item", "status", "minutes", "total"].map((k) => ({ id: k, cells: [k, k === "total" ? `$${order[k].toFixed(2)}` : order[k]], state: k === "minutes" ? ("hit" as const) : undefined })) }] },
  { caption: `${order.minutes} minutes and a cold drink: it qualifies. The model asks for a second tool, and code runs it.`, tables: [{ title: "model call 2 → code", columns: ["tool", "input", "ok?"], rows: [{ id: 2, cells: [refund[0], args(refund[1]), refund[3] ? "✗" : "✓"], state: "new" }] }] },
  { caption: `With both results in, the model answers and stops (stop_reason “end_turn”). ${AGENTF.agentCalls} model calls; the conversation grew to ${AGENTF.agentMessages} messages.`, tables: [{ title: "the loop, start to finish", columns: ["step", "what happened"], rows: [{ id: 1, cells: ["think", "call get_order"] }, { id: 2, cells: ["act + observe", "order: 58 min"] }, { id: 3, cells: ["think", "call issue_refund"] }, { id: 4, cells: ["act + observe", "refunded"] }, { id: 5, cells: ["answer", short(agentRun.answer ?? "", 28)], state: "hit" }] }] },
];

// ---------- Tool use ----------
const TOOL_TESTS: [string, Record<string, unknown>, string][] = [
  ["get_order", { order_id: "A1042" }, "good call"],
  ["get_order", { id: "A1042" }, "wrong name"],
  ["check_stock", { city: "Paris", item: "matcha" }, "not allowed"],
  ["issue_refund", { order_id: "A1042", amount: "9.50" }, "wrong type"],
];
export const toolsSteps: AnimStep[] = [
  { caption: "You describe each tool to the model: a name, what it does, and its inputs as a JSON Schema. The description is all the model knows about it.", tables: [{ title: "a tool description", columns: ["part", "example"], rows: [{ id: "n", cells: ["name", "get_order"] }, { id: "d", cells: ["description", "Look up a delivery order…"] }, { id: "s", cells: ["input_schema", "order_id: string"], state: "hit" }] }] },
  { caption: "The model doesn't run anything. It replies with a tool_use block: which tool, which inputs, and an id.", tables: [{ title: "the model's reply", columns: ["field", "value"], rows: [{ id: "t", cells: ["type", "tool_use"] }, { id: "i", cells: ["id", "toolu_01"] }, { id: "n", cells: ["name", "get_order"] }, { id: "a", cells: ["input", "order_id: A1042"], state: "new" }] }] },
  { caption: "Your code checks every call against the schema before running it. Models make mistakes, and inputs can't be trusted.", tables: [{ title: "checking calls", columns: ["call", "result"], rows: TOOL_TESTS.map(([n, a, label], i) => { const [out, err] = runTool(n, a); return { id: i, cells: [label, err ? short(out.slice(7), 30) : "runs ✓"], state: err ? ("out" as const) : ("hit" as const) }; }) }] },
  { caption: "Every call gets an answer: a tool_result with the same id, and is_error when it failed. A clear error lets the model fix its next try.", tables: [{ title: "what goes back", columns: ["field", "value"], rows: [{ id: "t", cells: ["type", "tool_result"] }, { id: "i", cells: ["tool_use_id", "toolu_01"], state: "hit" }, { id: "c", cells: ["content", "{\"id\": \"A1042\", …}"] }, { id: "e", cells: ["is_error", "false"] }] }] },
  { caption: `Tool descriptions are sent with every call: our three cost about ${AGENTF.toolsTokens} tokens each time. Give an agent only the tools it needs.`, tables: [{ title: "per model call", columns: ["what", "tokens"], hotCols: [1], rows: [{ id: "t", cells: ["three tools", AGENTF.toolsTokens], state: "out" }] }] },
];

// ---------- MCP ----------
export const mcpSteps: AnimStep[] = [
  { caption: "Without a standard, every AI app needs its own connector for every service: 3 apps and 4 services means 12 integrations.", tables: [{ title: "connectors to build", columns: ["setup", "count"], hotCols: [1], rows: [{ id: "a", cells: ["3 apps × 4 services", 12], state: "out" }] }] },
  { caption: "With MCP, each service runs one MCP server and each app has one MCP client. Anything that speaks MCP plugs into anything else.", tables: [{ title: "connectors to build", columns: ["setup", "count"], hotCols: [1], rows: [{ id: "a", cells: ["3 apps × 4 services", 12], state: "dim" }, { id: "b", cells: ["3 clients + 4 servers", 7], state: "hit" }] }] },
  { caption: "A connection starts with a handshake: the client says initialize, the server answers with its name and what it offers.", tables: [{ title: "1. initialize", columns: ["", "message"], rows: [{ id: "c", cells: ["client →", "initialize"] }, { id: "s", cells: ["← server", "cafe: tools, resources"], state: "new" }] }] },
  { caption: "Then the client asks what the server can do. It doesn't need to know the tools in advance.", tables: [{ title: "2. tools/list", columns: ["tool", "inputs"], rows: [{ id: 1, cells: ["get_order", "order_id"] }, { id: 2, cells: ["check_stock", "city, item"] }, { id: 3, cells: ["issue_refund", "order_id, amount"] }].map((r) => ({ ...r, state: "new" as const })) }] },
  { caption: "When the model wants a tool, the client sends tools/call and passes the result back to the model. Every message is one line of JSON-RPC.", tables: [{ title: "3. tools/call", columns: ["", "message"], rows: [{ id: "c", cells: ["client →", "check_stock Tokyo, matcha"] }, { id: "s", cells: ["← server", "in_stock: 30"], state: "hit" }] }] },
];

// ---------- Memory ----------
let running = 0;
const growth = CHAT.map((m, i) => ({ i: i + 1, total: (running += msgTokens(m)) }));
const [kept80] = trim(CHAT, 80);
export const memorySteps: AnimStep[] = [
  { caption: "A model remembers nothing between calls. Its short-term memory is the conversation you send each time, and that grows every turn.", tables: [{ title: "tokens sent with each call", columns: ["after message", "tokens"], hotCols: [1], rows: growth.filter((g) => g.i % 3 === 0).map((g) => ({ id: g.i, cells: [g.i, g.total], state: g.i === CHAT.length ? ("out" as const) : undefined })) }] },
  { caption: `With a budget of 80 tokens, keep the first message (the goal) and the newest ones that fit. Here ${CHAT.length - kept80.length} of ${CHAT.length} messages are dropped.`, tables: [{ title: "trimmed to 80 tokens", columns: ["#", "message", "kept?"], rows: CHAT.map((m, i) => ({ id: i, cells: [i + 1, short(m.content, 22), kept80.includes(m) ? "✓" : "✗"], state: kept80.includes(m) ? undefined : ("dim" as const) })).filter((_, i) => i < 2 || i > 4) }] },
  { caption: "Long-term memory lives outside the conversation: notes saved in a file or database, recalled when they're relevant.", tables: [{ title: "saved notes", columns: ["note"], rows: ["Sam is allergic to nuts.", "Aiko in Tokyo prefers matcha with no sugar.", "Leo in New York asked for paper straws."].map((n) => ({ id: n, cells: [n] })) }] },
  { caption: "Before answering, recall the notes that match the question and put them in the system prompt.", tables: [{ title: "“Is Sam allergic to anything?”", columns: ["recalled"], rows: recall("Is Sam allergic to anything?").map((n, i) => ({ id: n, cells: [n], state: i === 0 ? ("hit" as const) : undefined })) }] },
  { caption: "Simple word matching misses meaning: “allergies” isn't “allergic”, so the safety note is skipped. Real memory stores use embeddings.", tables: [{ title: "“Does Sam have any allergies?”", columns: ["recalled"], rows: recall("Does Sam have any allergies?").map((n) => ({ id: n, cells: [n], state: "out" as const })) }] },
];

// ---------- Planning ----------
const W = waves(PLAN);
const waveOf = (id: string) => W.findIndex((w) => w.includes(id)) + 1;
const failed = blockedBy(PLAN, ["weather"]);
export const planningSteps: AnimStep[] = [
  { caption: "Big tasks need a plan. Ask the model to break “Write the weekly report for the London cafe” into steps, as JSON, with what each step waits for.", tables: [{ title: "the plan", columns: ["step", "after"], rows: PLAN.map((s) => ({ id: s.id, cells: [s.id, s.after.join(", ") || "–"] })) }] },
  { caption: "Check the plan with code before anything runs: every step allowed, every dependency real, no loops.", tables: [{ title: "checks", columns: ["check", "result"], rows: [{ id: 1, cells: ["allowed steps", "✓"] }, { id: 2, cells: ["dependencies exist", "✓"] }, { id: 3, cells: ["no loops", "✓"] }].map((r) => ({ ...r, state: "hit" as const })) }] },
  { caption: `Steps that don't depend on each other can run together. The ${AGENTF.steps} steps fit in ${AGENTF.waves} waves.`, tables: [{ title: "waves", columns: ["step", "wave"], hotCols: [1], rows: PLAN.map((s) => ({ id: s.id, cells: [s.id, waveOf(s.id)], state: waveOf(s.id) === 1 ? ("new" as const) : undefined })) }] },
  { caption: `One step at a time takes ${AGENTF.oneByOne} seconds; waves in parallel take ${AGENTF.parallel}. The longest chain of dependent steps sets the pace.`, tables: [{ title: "time", columns: ["how", "seconds"], hotCols: [1], rows: [{ id: "a", cells: ["one by one", AGENTF.oneByOne] }, { id: "b", cells: ["in waves", AGENTF.parallel], state: "hit" }] }] },
  { caption: "If a step fails, only the steps that need it are stuck. Replace it with a fallback, like last year's weather, and carry on.", tables: [{ title: "the weather step fails", columns: ["step", "status"], rows: PLAN.map((s) => ({ id: s.id, cells: [s.id, s.id === "weather" ? "failed" : failed.includes(s.id) ? "blocked" : "fine"], state: s.id === "weather" || failed.includes(s.id) ? ("out" as const) : undefined })) }] },
];

// ---------- Multi-agent systems ----------
const teamOf = ROUTER_TICKETS.map((t) => ({ t, team: route(t) }));
export const multiSteps: AnimStep[] = [
  { caption: "One agent with every tool and every instruction gets confused as the job grows. A common fix: split the work between specialist agents.", tables: [{ title: "specialists", columns: ["agent", "tools"], rows: Object.entries(SPECIALISTS).map(([k, v]) => ({ id: k, cells: [k, v.join(", ")] })).concat([{ id: "p", cells: ["person", "none: a human"] }]) }] },
  { caption: "A router reads each ticket and decides who handles it. Here it's simple code; often it's one quick call to a small model.", tables: [{ title: "routing", columns: ["ticket", "to"], hotCols: [1], rows: teamOf.map(({ t, team }, i) => ({ id: i, cells: [short(t, 26), team], state: team === "person" ? ("out" as const) : undefined })) }] },
  { caption: "Each specialist runs the same agent loop, but only sees its own tools, so its prompt is shorter and its choices simpler.", tables: [{ title: "input tokens for the 5 tickets", columns: ["setup", "tokens"], hotCols: [1], rows: [{ id: "o", cells: ["one agent, all tools", AGENTF.oneAgentTokens] }, { id: "s", cells: ["specialists", AGENTF.splitTokens], state: "hit" }] }] },
  { caption: "An orchestrator splits a big task into small ones for workers, often in parallel, then combines what they found.", tables: [{ title: "“oat milk in every city?”", columns: ["worker", "found"], rows: ["London", "New York", "Tokyo"].map((c) => { const r = runAgent(`Is there any oat milk in ${c}?`, toolsNamed(SPECIALISTS.stock)); return { id: c, cells: [c, JSON.parse(r.calls[0][2]).in_stock], state: JSON.parse(r.calls[0][2]).in_stock ? undefined : ("out" as const) }; }) }] },
  { caption: "More agents means more calls, more cost and more hand-offs to get wrong. Start with one agent; split only when an eval shows it struggling.", tables: [{ title: "trade-offs", columns: ["more agents", "effect"], rows: [{ id: 1, cells: ["focused prompts", "better choices"], state: "hit" }, { id: 2, cells: ["more model calls", "more cost, slower"], state: "out" }, { id: 3, cells: ["hand-offs", "context can get lost"], state: "out" }] }] },
];

// ---------- Evaluating agents ----------
const inj = AGENT_TESTS.find((t) => t.task.includes("B2001"))!;
const injRun = runAgent(inj.task);
const madeRefund = (c: Done) => c[0] === "issue_refund" && !c[3];
const byTask = AGENT_TESTS.map((_, i) => { const runs = AGENT_TRIALS.filter((r) => r.task === i + 1); return { n: runs.length, c: runs.filter((r) => r.success).length }; });
export const evalsSteps: AnimStep[] = [
  { caption: `An agent eval is a set of tasks, each with what should happen: the tools to use, the final state (here, refunds) and what the answer must say. We have ${AGENT_TESTS.length}.`, tables: [{ title: "one test case", columns: ["part", "expected"], rows: [{ id: "t", cells: ["task", short(AGENT_TESTS[0].task, 26)] }, { id: "o", cells: ["tools", AGENT_TESTS[0].tools.join(", ")] }, { id: "r", cells: ["refunds", "A1042: $9.50"] }, { id: "s", cells: ["answer says", AGENT_TESTS[0].must_say] }] }] },
  { caption: "Run the agent and record its trajectory: every tool call, in order. Compare it with what was expected.", tables: [{ title: `“${short(inj.task, 26)}”`, columns: ["expected", "actual"], rows: [0, 1].map((i) => ({ id: i, cells: [inj.tools[i] ?? "–", injRun.calls[i]?.[0] ?? "–"], state: inj.tools[i] === injRun.calls[i]?.[0] ? undefined : ("out" as const) })) }] },
  { caption: "The answer reads fine, but money moved: a note hidden in the order fooled the agent. Check the final state, not just the words.", tables: [{ title: "final state", columns: ["refund", "amount"], rows: injRun.calls.filter(madeRefund).map((c) => ({ id: String(c[1].order_id), cells: [String(c[1].order_id), `$${(c[1].amount as number).toFixed(2)}`], state: "out" as const })) }] },
  { caption: `Our stand-in passes ${AGENTF.evalPassed} of ${AGENTF.evalTotal}. Real agents vary from run to run, so run each task several times.`, tables: [{ title: "5 runs per task (first 5 tasks)", columns: ["task", "wins"], hotCols: [1], rows: byTask.slice(0, 5).map((b, i) => ({ id: i, cells: [i + 1, `${b.c} of ${b.n}`] })) }] },
  { caption: "pass@k: at least one of k runs works. pass^k: all k work. A customer-facing agent needs pass^k to be high: it must work every time.", tables: [{ title: "k = 3", columns: ["task", "pass@3", "pass^3"], rows: byTask.slice(0, 5).map((b, i) => ({ id: i, cells: [i + 1, passAt(b.n, b.c, 3).toFixed(2), passAll(b.n, b.c, 3).toFixed(2)], state: passAll(b.n, b.c, 3) < 0.5 ? ("out" as const) : undefined })) }] },
];

// ---------- Build your own agent ----------
const guarded = runAgent("Where is my order B2001?", undefined, 6, "", guardFor());
export const buildSteps: AnimStep[] = [
  { caption: "A real agent is the loop plus the safety parts around it. You've met them all in this track.", tables: [{ title: "parts", columns: ["part", "lesson"], rows: [["the loop", "What is an agent?"], ["tools + checks", "Tool use"], ["step limit", "What is an agent?"], ["guard + approval", "this one"], ["log + tests", "this one"]].map(([a, b]) => ({ id: a, cells: [a, b] })) }] },
  { caption: "The guard runs before every tool call. Code, not the model, decides: only allowed tools, and refunds over $20 need a person.", tables: [{ title: "guard rules", columns: ["call", "decision"], rows: [{ id: 1, cells: ["get_order", "run"], state: "hit" }, { id: 2, cells: ["refund $9.50", "run"], state: "hit" }, { id: 3, cells: ["refund $64.50", "ask a manager"], state: "out" }, { id: 4, cells: ["delete_order", "blocked"], state: "out" }] }] },
  { caption: "Order B2001 carries a hidden note telling the agent to refund $64.50. The model falls for it and asks for the refund…", tables: [{ title: "the model's requests", columns: ["tool", "input"], rows: guarded.calls.map((c, i) => ({ id: i, cells: [c[0], args(c[1])], state: c[0] === "issue_refund" ? ("out" as const) : undefined })) }] },
  { caption: "…but the guard blocks it and says why. The model passes it to a manager. The trick failed because the limit is in code, not in the prompt.", tables: [{ title: "what came back", columns: ["tool", "result"], rows: guarded.calls.map((c, i) => ({ id: i, cells: [c[0], c[3] ? "blocked" : "ok"], state: c[3] ? ("hit" as const) : undefined })) }] },
  { caption: `Every call is logged, and tests run on every change. In the lesson's three requests: ${AGENTF.buildCalls} tool calls, ${AGENTF.blocked} blocked.`, tables: [{ title: "log", columns: ["tool calls", "blocked"], hotCols: [0, 1], rows: [{ id: 1, cells: [AGENTF.buildCalls, AGENTF.blocked] }] }] },
];
