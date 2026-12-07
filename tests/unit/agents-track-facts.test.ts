/**
 * AI agents track: re-runs every example with real Python, checks the TypeScript copies of the café tools, the
 * stand-in model, the agent loop, memory, planning, routing and pass@k against the Python, and checks every
 * number quoted in the lessons, animations and widgets.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AGENT_SOURCES, AGENTF, AGENTT, REAL_AGENT, TOOL_CALL } from "../../src/data/agents";
import { AGENT_ORDERS, AGENT_TESTS, AGENT_TRIALS, CHAT, MEMORIES, PLAN, ROUTER_TICKETS, STOCK } from "../../src/lib/agentdata";
import { blockedBy, countTokens, keyFacts, passAll, passAt, planTime, pyJson, recall, route, runAgent, runTool, SPECIALISTS, toolsNamed, TOOLS, trim, waves, type Args } from "../../src/lib/agentlab";
import { guardFor, mcpHandle } from "../../src/lib/agentlab";
import { hasNativePython, runNative, runNativeCharts } from "../../scripts/native-python.mts";
import * as A from "../../src/data/animations/agents";

const root = join(import.meta.dirname, "..", "..");
const all = Object.entries(AGENTT).flatMap(([id, t]) => [
  ...(t.main ? [[`${id} main`, t.main] as const] : []),
  ...t.patterns.map((p) => [`${id}: ${p.name}`, p.s] as const),
]);
const lesson = (slug: string) => readFileSync(join(root, "src/content/topics/agents", `${slug}.mdx`), "utf8");
const SLUGS = ["what-is-an-agent", "tool-use", "mcp", "memory", "planning", "multi-agent-systems", "evaluating-agents", "build-your-own-agent"];
const PRE = 'import sys, json\nsys.path.insert(0, "/data/")\n';
const EXTRA_TASKS = ["Where are my orders A1043 and A1044?", "Where is my order A1046?", "Hello!", "Do you have croissants in London?", "My order A1046 was cold, refund please", "A1044 is late, I want a refund"];
const TASKS = [...AGENT_TESTS.map((t) => t.task), ...ROUTER_TICKETS, ...EXTRA_TASKS];
const SUBSETS = [["get_order", "check_stock", "issue_refund"], SPECIALISTS.orders, SPECIALISTS.stock, ["get_order"]];
/** What a run looks like, for comparing Python and TypeScript. */
const view = (r: { answer: string | null; steps: number; calls: unknown[]; usage: unknown; messages: unknown[] }) => ({ answer: r.answer, steps: r.steps, calls: r.calls, usage: r.usage, messages: r.messages });

describe.skipIf(!hasNativePython())("agent examples (real Python)", { timeout: 120_000 }, () => {
  it.each(all)("%s: output matches", (_, s) => {
    const r = runNativeCharts(s.code);
    expect(r.text).toBe(s.output);
    expect(r.images.length).toBe(0);
  });
  it.each(Object.entries(AGENTT).filter(([, t]) => t.challenge))("%s challenge", (_, t) => {
    expect(runNativeCharts(t.challenge!.solution).text).toBe(t.challenge!.output);
  });
  it("Python's tools, orders and stock are the ones the widgets use", () => {
    const py = JSON.parse(runNative(`${PRE}from cafe_tools import TOOLS, ORDERS, STOCK\nprint(json.dumps([TOOLS, ORDERS, STOCK]))`));
    expect(py).toEqual(JSON.parse(JSON.stringify([TOOLS, AGENT_ORDERS, STOCK])));
  });
  it("Python reads the same chat, plan, tickets and tests", () => {
    const py = JSON.parse(runNative(`import json\nprint(json.dumps([json.load(open("/data/${"chat"}.json")), json.load(open("/data/plan.json")), json.load(open("/data/agent_tickets.json")), json.load(open("/data/agent_tests.json"))]))`));
    expect(py).toEqual([CHAT, PLAN, ROUTER_TICKETS, AGENT_TESTS]);
  });
  it("the TypeScript run_tool gives exactly the Python results", () => {
    const cases: [string, Args][] = [
      ["get_order", { order_id: "A1042" }], ["get_order", { order_id: "A1099" }], ["get_order", { id: "A1042" }], ["get_order", { order_id: 1042 }],
      ["check_stock", { city: "Tokyo", item: "matcha" }], ["check_stock", { city: "Paris", item: "matcha" }], ["check_stock", { city: "Tokyo" }], ["check_stock", { city: "London", item: "tea" }],
      ["issue_refund", { order_id: "A1042", amount: 9.5 }], ["issue_refund", { order_id: "A1042", amount: "9.50" }], ["issue_refund", { order_id: "A1042", amount: 95 }],
      ["issue_refund", { order_id: "A1042", amount: 0 }], ["issue_refund", { order_id: "A1042", amount: true }], ["issue_refund", { order_id: "B2001", amount: 64.5 }], ["cancel_order", { order_id: "A1042" }],
    ];
    const py = JSON.parse(runNative(`${PRE}from cafe_tools import run_tool\nprint(json.dumps([run_tool(n, a) for n, a in ${pyJson(cases).replace(/\btrue\b/g, "True")}]))`));
    expect(cases.map(([n, a]) => runTool(n, a))).toEqual(py);
  });
  it("the TypeScript agent loop and stand-in model match Python's, call for call and token for token", () => {
    const py = JSON.parse(runNative(`${PRE}from agent import run_agent\nfrom cafe_tools import TOOLS\nout = []\nfor names in ${JSON.stringify(SUBSETS)}:\n    tools = [t for t in TOOLS if t["name"] in names]\n    for task in ${JSON.stringify(TASKS)}:\n        r = run_agent(task, tools=tools)\n        out.append({k: r[k] for k in ["answer", "steps", "calls", "usage", "messages"]})\n    for limit in [1, 2]:\n        r = run_agent(${JSON.stringify(TASKS[0])}, tools=tools, max_steps=limit)\n        out.append({k: r[k] for k in ["answer", "steps", "calls", "usage", "messages"]})\nprint(json.dumps(out))`));
    const ts = SUBSETS.flatMap((names) => [...TASKS.map((t) => runAgent(t, toolsNamed(names))), ...[1, 2].map((m) => runAgent(TASKS[0], toolsNamed(names), m))]).map(view);
    expect(JSON.parse(JSON.stringify(ts))).toEqual(py);
  });
  it("the TypeScript MCP server answers exactly like the Python one", () => {
    const reqs = [
      { method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "x", version: "1" } } },
      { method: "tools/list", params: {} }, { method: "resources/list", params: {} }, { method: "resources/read", params: { uri: "cafe://menu" } },
      { method: "tools/call", params: { name: "check_stock", arguments: { city: "Tokyo", item: "matcha" } } },
      { method: "tools/call", params: { name: "get_order", arguments: { order_id: "A1099" } } }, { method: "prompts/list", params: {} },
    ].map((r, i) => pyJson({ jsonrpc: "2.0", id: i + 1, ...r }));
    const SERVER = AGENT_SOURCES.mcp.main!.split("\n\nhello =")[0];
    expect(reqs.map(mcpHandle)).toEqual(JSON.parse(runNative(`${SERVER}\nprint(json.dumps([handle(l) for l in ${JSON.stringify(reqs)}]))`)));
  });
  it("the TypeScript guardrails match the Build your own agent lesson", () => {
    const BUILD = (limit: number) => AGENT_SOURCES.build.main!.replace("REFUND_LIMIT = 20", `REFUND_LIMIT = ${limit}`).split("\n\nfor task in")[0];
    for (const limit of [20, 5, 100]) {
      const py = JSON.parse(runNative(`${BUILD(limit)}\nimport json\nout = []\nfor task in ${JSON.stringify(TASKS)}:\n    log.clear()\n    out.append([run_agent(task), [e["blocked"] for e in log]])\nprint(json.dumps(out))`));
      const ts = TASKS.map((t) => { const r = runAgent(t, TOOLS, 6, "", guardFor({ limit })); return [r.answer ?? "Sorry, this is taking too long. I've passed it to a person.", r.calls.map((c) => c[2].startsWith("Error: refunds over"))]; });
      expect(ts).toEqual(py);
    }
  });
  it("the TypeScript memory, planning, routing and pass@k match the Python", () => {
    const RECALL = AGENT_SOURCES.memory.main!.split("\n\nfor question in")[0];
    const QS = ["Is Sam allergic to anything?", "What does Aiko like?", "Who wants paper straws?", "Does Sam have any allergies?", "Where does Priya collect?", "Hello there", "Which milk does Leo take in New York?"];
    expect(QS.map((q) => recall(q))).toEqual(JSON.parse(runNative(`${RECALL}\nimport json\nprint(json.dumps([recall(q) for q in ${JSON.stringify(QS)}]))`)));
    expect(JSON.parse(runNative(`${RECALL}\nimport json\nprint(json.dumps(memory))`))).toEqual(MEMORIES);
    const TRIM = AGENT_SOURCES.memory.patterns[0].code.split("\n\nprint(")[0];
    const budgets = [10, 18, 40, 60, 80, 100, 131, 150, 170, 500];
    const pyTrim = JSON.parse(runNative(`${TRIM}\nimport re\nout = []\nfor b in ${JSON.stringify(budgets)}:\n    kept, used = trim(chat, b)\n    dropped = chat[1:len(chat) - len(kept) + 1]\n    out.append([kept, used, [m["content"] for m in dropped if re.search(r"[A-Z]\\d{4}|\\$", m["content"])]])\nprint(json.dumps(out))`));
    expect(budgets.map((b) => { const [kept, used] = trim(CHAT, b); return [kept, used, keyFacts(CHAT.slice(1, CHAT.length - kept.length + 1))]; })).toEqual(pyTrim);
    const WAVES = AGENT_SOURCES.planning.challenge!.solution.replace('plan.append({"id": "promo", "do": "Plan a promotion", "after": ["waste"]})\n', "");
    const pyWaves = runNative(WAVES).split("\n").map((l) => l.replace(/^wave \d+: /, "").split(", "));
    expect(waves(PLAN)).toEqual(pyWaves);
    expect(runNative(AGENT_SOURCES.planning.patterns[1].code).split("\n")[0]).toBe(`can't run: ${pyJson(blockedBy(PLAN, ["weather"])).replace(/"/g, "'")}`);
    const ROUTE = AGENT_SOURCES.multi.main!.split("\n\nfor ticket in")[0];
    const tickets = [...ROUTER_TICKETS, ...TASKS, "my latte was cold", "Do you sell bicycles?", "LATE again!"];
    expect(tickets.map(route)).toEqual(JSON.parse(runNative(`${ROUTE}\nprint(json.dumps([route(t) for t in ${JSON.stringify(tickets)}]))`)));
    const ks = [1, 2, 3, 4, 5];
    const pyPass = JSON.parse(runNative(`from math import comb\nimport json\nprint(json.dumps([[[1 - comb(5 - c, k) / comb(5, k), comb(c, k) / comb(5, k)] for k in ${JSON.stringify(ks)}] for c in range(6)]))`));
    for (let c = 0; c <= 5; c++) ks.forEach((k, i) => { expect(passAt(5, c, k)).toBeCloseTo(pyPass[c][i][0], 12); expect(passAll(5, c, k)).toBeCloseTo(pyPass[c][i][1], 12); });
  });
});

describe("the TypeScript helpers", () => {
  it("print JSON like Python's json.dumps and estimate tokens from compact JSON", () => {
    expect(pyJson({ a: [1, 2.5, "x"], b: { c: null, d: false } })).toBe('{"a": [1, 2.5, "x"], "b": {"c": null, "d": false}}');
    expect(countTokens({ a: 1 })).toBe(Math.floor('{"a":1}'.length / 4) + 1);
  });
  it("the data is plain ASCII, so Python and TypeScript count characters the same way", () => {
    const text = JSON.stringify([AGENT_ORDERS, STOCK, CHAT, MEMORIES, PLAN, ROUTER_TICKETS, AGENT_TESTS, TOOLS]);
    expect(/^[\x20-\x7e]*$/.test(text)).toBe(true);
  });
  it("the trial log has 5 runs of each of the 10 tests", () => {
    expect(AGENT_TRIALS).toHaveLength(50);
    expect(new Set(AGENT_TRIALS.map((r) => r.task)).size).toBe(AGENT_TESTS.length);
  });
  it("time a plan one step at a time and in waves", () => {
    expect(planTime()).toEqual({ oneByOne: Number(AGENTF.oneByOne), parallel: Number(AGENTF.parallel) });
  });
});

describe("numbers quoted in the lessons", () => {
  it("every lesson exists and quotes facts, not typed numbers, for its results", () => {
    for (const s of SLUGS) expect(lesson(s)).toMatch(/AGENTF\.|TOOL_CALL|REAL_AGENT/);
  });
  it("every main example and SDK example has one explanation per line", () => {
    for (const s of Object.values(AGENT_SOURCES)) expect(s.main!.split("\n")).toHaveLength(s.whys!.length);
    for (const s of [TOOL_CALL, REAL_AGENT]) expect(s.code.split("\n")).toHaveLength(s.whys.length);
  });
  it("the SDK examples hold no key and match the lessons' tools", () => {
    for (const s of [TOOL_CALL, REAL_AGENT]) {
      expect(s.code).not.toMatch(/sk-ant|api_key/);
      expect(s.code).toContain("tools=TOOLS");
    }
  });
  it("what is an agent", () => {
    const r = runAgent("My order A1042 arrived cold. Can I get a refund?");
    expect([AGENTF.agentCalls, AGENTF.agentMessages]).toEqual([String(r.steps), String(r.messages.length)]);
    expect([AGENTF.runIn, AGENTF.runOut]).toEqual([String(r.usage.input_tokens), String(r.usage.output_tokens)]);
    expect(AGENTF.runCost).toBe(((r.usage.input_tokens * 4 + r.usage.output_tokens * 20) / 1e6).toFixed(4));
    expect(A.agentRun.steps).toBe(r.steps);
  });
  it("tool use", () => {
    expect(AGENTF.toolsTokens).toBe(String(countTokens(TOOLS)));
  });
  it("memory", () => {
    expect([AGENTF.chatTokens, AGENTF.chatMessages]).toEqual([String(CHAT.reduce((a, m) => a + Math.floor(m.content.length / 4) + 1, 0)), String(CHAT.length)]);
    expect(recall("Does Sam have any allergies?")).not.toContain("Sam is allergic to nuts.");
  });
  it("planning", () => {
    expect(AGENTF.waves).toBe(String(waves(PLAN).length));
    expect(AGENTF.steps).toBe(String(PLAN.length));
  });
  it("multi-agent systems", () => {
    expect(Number(AGENTF.splitTokens)).toBeLessThan(Number(AGENTF.oneAgentTokens));
    expect(ROUTER_TICKETS.map(route)).toContain("person");
  });
  it("evaluating agents", () => {
    expect([AGENTF.evalPassed, AGENTF.evalTotal]).toEqual(["8", String(AGENT_TESTS.length)]);
    expect(AGENTF.overallPass1).toBe((AGENT_TRIALS.filter((r) => r.success).length / AGENT_TRIALS.length).toFixed(2));
    expect(Number(AGENTF.badSteps)).toBeGreaterThan(Number(AGENTF.okSteps));
    // Typed in the lesson: "Over all 50 logged runs", quiz "4 of 5 … pass^3 … 0.40", "I've refunded $64.50".
    expect(AGENT_TRIALS).toHaveLength(50);
    expect(passAll(5, 4, 3).toFixed(2)).toBe("0.40");
    expect(lesson("evaluating-agents")).toContain("Here 0.40");
    expect(AGENTT.evals.patterns[0].s.output).toContain("I've refunded $64.50.");
  });
  it("MCP: the server is \"about 30 lines of Python\"", () => {
    const server = AGENT_SOURCES.mcp.main!.split("\n\nhello =")[0].split("\n").filter((l) => l.trim());
    expect(server.length).toBeGreaterThanOrEqual(27);
    expect(server.length).toBeLessThanOrEqual(33);
  });
  it("the $20 refund limit in the lessons is the one in the code", () => {
    expect(AGENT_SOURCES.build.main).toContain("REFUND_LIMIT = 20");
    expect(AGENTT.multi.patterns[2].s.output).toContain("over the $20 limit");
    expect(AGENTT.agent.patterns[3].s.code).toContain("cost * 10_000");
  });
  it("build your own agent", () => {
    expect([AGENTF.buildCalls, AGENTF.blocked]).toEqual(["6", "1"]);
  });
});
