/** Interactive widgets for the AI agents track, part 1: the agent loop, tool calls, MCP and memory. */
import { useState } from "preact/hooks";
import { Slider, Tile } from "./MLWidgets";
import { CHAT, MEMORIES } from "../../lib/agentdata";
import { keyFacts, mcpHandle, msgTokens, pyJson, recall, runAgent, runTool, TOOLS, trim, type Run } from "../../lib/agentlab";
import "./islands.css";

const fmtArgs = (a: Record<string, unknown>) => Object.entries(a).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(", ");

type Ev = { kind: "user" | "think" | "tool" | "answer"; label: string; text: string; tokens?: number };
/** The agent's run as a list of events: the request, each model call, each tool run, the answer. */
function eventsOf(task: string, run: Run): Ev[] {
  const ev: Ev[] = [{ kind: "user", label: "Customer", text: task }];
  let ci = 0;
  run.responses.forEach((r, i) => {
    const uses = r.content.filter((b) => b.type === "tool_use") as { name: string; input: Record<string, unknown> }[];
    if (r.stop_reason === "end_turn") ev.push({ kind: "answer", label: `Model call ${i + 1}: answer`, text: (r.content[0] as { text: string }).text, tokens: r.usage.input_tokens });
    else {
      ev.push({ kind: "think", label: `Model call ${i + 1}: asks for a tool`, text: uses.map((u) => `${u.name}(${fmtArgs(u.input)})`).join("\n"), tokens: r.usage.input_tokens });
      uses.forEach(() => { const c = run.calls[ci++]; ev.push({ kind: "tool", label: `Your code runs ${c[0]}${c[3] ? " (error)" : ""}`, text: c[2] }); });
    }
  });
  if (run.answer === null) ev.push({ kind: "answer", label: "Stopped", text: "The step limit was reached before an answer." });
  return ev;
}

const LOOP_TASKS = ["My order A1042 arrived cold. Can I get a refund?", "Where are my orders A1043 and A1044?", "Is there any oat milk in New York?", "Refund order A1099 please, it was cold."];
/** What is an agent?: step through the loop for a request, one event at a time. */
export function AgentLoopLab() {
  const [task, setTask] = useState(LOOP_TASKS[0]);
  const [shown, setShown] = useState(1);
  const ev = eventsOf(task, runAgent(task));
  const visible = ev.slice(0, shown);
  const calls = visible.filter((e) => e.kind === "think" || e.kind === "answer").length;
  const last = visible[visible.length - 1];
  return (
    <div class="pg">
      <label class="dl-select llm-select">Request: <select value={task} onChange={(e) => { setTask((e.target as HTMLSelectElement).value); setShown(1); }}>{LOOP_TASKS.map((t) => <option value={t}>{t}</option>)}</select></label>
      <ol class="ag-feed" aria-live="polite">
        {visible.map((e) => (
          <li class={`ag-ev ag-${e.kind}`}>
            <span class="ag-label">{e.label}</span>
            <span class="ag-text">{e.text}</span>
          </li>
        ))}
      </ol>
      <div class="ag-row">
        <button type="button" class="btn small" onClick={() => setShown(shown + 1)} disabled={shown >= ev.length}>Next step →</button>
        <button type="button" class="btn small ghost" onClick={() => setShown(1)} disabled={shown === 1}>Start again</button>
        <button type="button" class="btn small ghost" onClick={() => setShown(ev.length)} disabled={shown >= ev.length}>Show all</button>
      </div>
      <div class="db-tiles">
        <Tile k="Model calls" v={String(calls)} />
        <Tile k="Tool runs" v={String(visible.filter((e) => e.kind === "tool").length)} />
        <Tile k="Last call sent" v={last.tokens ? `${last.tokens} tokens` : "–"} s="grows every step" />
      </div>
      <p class="isl-status">{last.kind === "user" ? "Press Next step: the model decides what to do first." : last.kind === "think" ? "The model only asks. Nothing has happened yet: your code decides whether and how to run it." : last.kind === "tool" ? "Your code ran the tool. Its result goes back to the model in the next call." : "No more tool requests: the loop ends with the model's answer."}</p>
    </div>
  );
}

const PRESETS: Record<string, { label: string; args: Record<string, unknown> }[]> = {
  get_order: [{ label: "good", args: { order_id: "A1042" } }, { label: "unknown order", args: { order_id: "A1099" } }, { label: "wrong name", args: { id: "A1042" } }],
  check_stock: [{ label: "good", args: { city: "Tokyo", item: "matcha" } }, { label: "city not allowed", args: { city: "Paris", item: "matcha" } }, { label: "missing input", args: { city: "Tokyo" } }],
  issue_refund: [{ label: "good", args: { order_id: "A1042", amount: 9.5 } }, { label: "text, not a number", args: { order_id: "A1042", amount: "9.50" } }, { label: "too much", args: { order_id: "A1042", amount: 95 } }],
};
/** Tool use: write a tool call's inputs and see the tool_result your code would send back. */
export function ToolCallLab() {
  const [name, setName] = useState("get_order");
  const [text, setText] = useState(JSON.stringify(PRESETS.get_order[0].args));
  let parsed: Record<string, unknown> | null = null;
  try { const v = JSON.parse(text); parsed = v && typeof v === "object" && !Array.isArray(v) ? v : null; } catch { parsed = null; }
  const [out, isError] = parsed ? runTool(name, parsed) : ["Error: the inputs must be a JSON object, like {\"order_id\": \"A1042\"}", true];
  const tool = TOOLS.find((t) => t.name === name)!;
  return (
    <div class="pg">
      <div class="isl-tabs" role="group" aria-label="Tool">
        {TOOLS.map((t) => <button type="button" class="isl-tab" aria-selected={name === t.name} onClick={() => { setName(t.name); setText(JSON.stringify(PRESETS[t.name][0].args)); }}>{t.name}</button>)}
      </div>
      <p class="ag-desc"><b>Description:</b> {tool.description}<br /><b>Inputs:</b> {Object.entries(tool.input_schema.properties).map(([k, s]) => `${k} (${s.type}${s.enum ? ": " + s.enum.join(" / ") : ""})`).join(", ")}</p>
      <div class="dl-words" role="group" aria-label="Example inputs">
        {PRESETS[name].map((p) => <button type="button" class="btn small ghost" aria-pressed={text === JSON.stringify(p.args)} onClick={() => setText(JSON.stringify(p.args))}>{p.label}</button>)}
      </div>
      <label class="llm-field"><span>The model's tool_use input (JSON)</span>
        <textarea rows={2} value={text} maxLength={300} spellcheck={false} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </label>
      <pre class="llm-pre llm-json" tabIndex={0} aria-label="The tool_result your code sends back" aria-live="polite">{JSON.stringify({ type: "tool_result", tool_use_id: "toolu_01", content: out, is_error: isError }, null, 2)}</pre>
      <p class={`llm-verdict ${isError ? "llm-bad" : "llm-ok"}`} aria-live="polite">{isError ? "is_error: true. The model reads the message and can fix its next call." : "The tool ran. Its result goes back as text, matched to the call by tool_use_id."}</p>
    </div>
  );
}

const MCP_REQS: { label: string; method: string; params: Record<string, unknown> }[] = [
  { label: "initialize", method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "lesson", version: "1.0.0" } } },
  { label: "tools/list", method: "tools/list", params: {} },
  { label: "tools/call", method: "tools/call", params: { name: "check_stock", arguments: { city: "Tokyo", item: "matcha" } } },
  { label: "resources/read", method: "resources/read", params: { uri: "cafe://menu" } },
  { label: "unknown method", method: "prompts/list", params: {} },
];
/** MCP: send JSON-RPC requests to the café's MCP server and read the raw replies. */
export function MCPLab() {
  const [i, setI] = useState(0);
  const [started, setStarted] = useState(false);
  const r = MCP_REQS[i];
  const line = pyJson({ jsonrpc: "2.0", id: i + 1, method: r.method, params: r.params });
  const reply = JSON.parse(mcpHandle(line));
  const pick = (k: number) => { setI(k); if (k === 0) setStarted(true); };
  return (
    <div class="pg">
      <div class="dl-words" role="group" aria-label="Request to send">
        {MCP_REQS.map((q, k) => <button type="button" class="btn small ghost" aria-pressed={i === k} onClick={() => pick(k)}>{q.label}</button>)}
      </div>
      <div class="ag-two">
        <div><p class="ag-label">Client sends</p><pre class="llm-pre" tabIndex={0} aria-label="Request">{JSON.stringify(JSON.parse(line), null, 2)}</pre></div>
        <div><p class="ag-label">Server replies</p><pre class="llm-pre" tabIndex={0} aria-label="Reply" aria-live="polite">{JSON.stringify(reply, null, 2)}</pre></div>
      </div>
      <p class="isl-status">{reply.error ? "A protocol error: this server has no such method. Compare it with a tool that ran and failed, which comes back as a result with isError true." : i === 0 ? "The handshake: the server says which protocol version it speaks and what it offers." : !started ? "A real client always sends initialize first. Try it." : i === 1 ? "The client learns the tools at run time, so any MCP server's tools plug into any MCP app." : i === 2 ? "The server runs the tool and returns content blocks. The client passes them to the model as a tool result." : "Resources are data (here the menu) that the app can add to the model's context."}</p>
    </div>
  );
}

const RECALL_QS = ["Is Sam allergic to anything?", "Does Sam have any allergies?", "What does Aiko like?", "Who collects in London?"];
/** Memory: trim a long chat to a token budget, and recall long-term notes for a question. */
export function MemoryLab() {
  const [budget, setBudget] = useState(80);
  const [summary, setSummary] = useState(true);
  const [q, setQ] = useState(RECALL_QS[0]);
  const [kept, used] = trim(CHAT, budget);
  const dropped = CHAT.slice(1, CHAT.length - kept.length + 1);
  const facts = summary ? keyFacts(dropped) : [];
  const total = CHAT.reduce((a, m) => a + msgTokens(m), 0);
  const notes = recall(q);
  return (
    <div class="pg">
      <div class="mw-weights">
        <Slider label="Token budget for the conversation" value={budget} min={20} max={180} step={10} onInput={setBudget} />
      </div>
      <label class="ml-check"><input type="checkbox" checked={summary} onChange={(e) => setSummary((e.target as HTMLInputElement).checked)} /> Keep a summary of what's dropped</label>
      <div class="db-tiles" aria-live="polite">
        <Tile k="Messages kept" v={`${kept.length} of ${CHAT.length}`} />
        <Tile k="Tokens" v={`${used + facts.reduce((a, f) => a + Math.floor(f.length / 4) + 1, 0)}`} s={`budget ${budget}${facts.length ? " + summary" : ""}; whole chat ${total}`} />
      </div>
      {facts.length > 0 && <p class="ag-summary"><b>Summary in the system prompt:</b> {facts.join(" ")}</p>}
      <ol class="ag-chat">
        {CHAT.map((m) => <li class={kept.includes(m) ? `ag-${m.role}` : `ag-${m.role} ag-dropped`}><span class="visually-hidden">{kept.includes(m) ? "kept: " : "dropped: "}</span><b>{m.role}:</b> {m.content}</li>)}
      </ol>
      <fieldset class="llm-parts llm-one"><legend>Long-term memory: recall notes for a question</legend>
        <label class="dl-select llm-select">Question: <select value={q} onChange={(e) => setQ((e.target as HTMLSelectElement).value)}>{RECALL_QS.map((s) => <option value={s}>{s}</option>)}</select></label>
        <ul class="llm-list llm-plain">{MEMORIES.map((n) => <li class={notes.includes(n) ? "llm-in" : "ag-faint"}>{notes.includes(n) ? "✓ " : ""}{n}</li>)}</ul>
      </fieldset>
      <p class="isl-status">{q.includes("allergies") ? "Word matching fails here: \"allergies\" isn't \"allergic\", so the allergy note is missed. Embeddings match meaning instead." : kept.length <= 2 ? "Only the first message (the goal) and the last reply fit. Without a summary, the refund and stock facts are gone." : "The newest messages and the first one are kept, so the agent knows the goal and the latest state."}</p>
    </div>
  );
}
