/** Interactive widgets for the AI agents track, part 2: planning, routing, pass@k and a guarded agent. */
import { useState } from "preact/hooks";
import { Slider, Tile } from "./MLWidgets";
import { AGENT_TESTS, AGENT_TRIALS, PLAN } from "../../lib/agentdata";
import { blockedBy, guardFor, passAll, passAt, planTime, route, runAgent, SPECIALISTS, toolsNamed, TOOLS, waves } from "../../lib/agentlab";
import "./islands.css";

const fmtArgs = (a: Record<string, unknown>) => Object.values(a).map((v) => (typeof v === "number" ? `$${v.toFixed(2)}` : String(v))).join(", ");

/** Planning: make steps fail and see which steps are stuck, the waves, and how long the plan takes. */
export function PlanLab() {
  const [failed, setFailed] = useState<string[]>([]);
  const W = waves(PLAN);
  const stuck = blockedBy(PLAN, failed);
  const t = planTime();
  const toggle = (id: string) => setFailed(failed.includes(id) ? failed.filter((f) => f !== id) : [...failed, id]);
  return (
    <div class="pg">
      <fieldset class="llm-parts llm-one"><legend>Make a step fail</legend>
        {PLAN.map((s) => <label class="ml-check"><input type="checkbox" checked={failed.includes(s.id)} onChange={() => toggle(s.id)} /> {s.id}</label>)}
      </fieldset>
      <table class="mw-table ag-table">
        <thead><tr><th scope="col">Step</th><th scope="col">Wave</th><th scope="col">Status</th></tr></thead>
        <tbody aria-live="polite">
          {PLAN.map((s) => {
            const status = failed.includes(s.id) ? "failed" : stuck.includes(s.id) ? "stuck" : "runs";
            return <tr class={status === "runs" ? "" : "ag-bad"}><th scope="row">{s.do}</th><td>{W.findIndex((w) => w.includes(s.id)) + 1}</td><td>{status === "runs" ? "✓ runs" : status === "failed" ? "✗ failed" : "– stuck"}</td></tr>;
          })}
        </tbody>
      </table>
      <div class="db-tiles">
        <Tile k="One step at a time" v={`${t.oneByOne} s`} />
        <Tile k="Waves in parallel" v={`${t.parallel} s`} s={`${W.length} waves`} />
        <Tile k="Steps that can run" v={`${PLAN.length - failed.length - stuck.length} of ${PLAN.length}`} />
      </div>
      <p class="isl-status">{!failed.length ? "Steps in the same wave don't depend on each other, so they can run at the same time. Tick a step to make it fail." : failed.includes("report") && failed.length === 1 ? "Only the last step failed, so everything else is done: retry just that step." : `${stuck.length} step${stuck.length === 1 ? "" : "s"} can't run without ${failed.join(" and ")}. Replan: replace the failed step with a fallback instead of starting over.`}</p>
    </div>
  );
}

const ROUTE_EXAMPLES = ["My order A1042 arrived cold. Can I get a refund?", "Do you have matcha in Tokyo?", "Can I book the London cafe for a birthday party?", "Where is my order B2001?", "Is there any oat milk in New York?"];
/** Multi-agent systems: route a ticket to a specialist and compare it with one agent that has every tool. */
export function RouterLab() {
  const [ticket, setTicket] = useState(ROUTE_EXAMPLES[0]);
  const team = route(ticket);
  const tools = team === "person" ? [] : toolsNamed(SPECIALISTS[team]);
  const special = team === "person" ? null : runAgent(ticket, tools);
  const single = runAgent(ticket, TOOLS);
  return (
    <div class="pg">
      <label class="llm-field"><span>A customer ticket</span>
        <input type="text" value={ticket} maxLength={120} onInput={(e) => setTicket((e.target as HTMLInputElement).value)} />
      </label>
      <div class="dl-words" role="group" aria-label="Example tickets">
        {ROUTE_EXAMPLES.map((s) => <button type="button" class="btn small ghost" aria-pressed={ticket === s} onClick={() => setTicket(s)}>{s}</button>)}
      </div>
      <p class={`llm-verdict ${team === "person" ? "llm-bad" : "llm-ok"}`} aria-live="polite">Router → {team === "person" ? "a person (no agent can help)" : `the ${team} agent, with ${tools.map((t) => t.name).join(" and ")}`}</p>
      {special && <ol class="ag-feed">
        {special.calls.map((c) => <li class="ag-ev ag-tool"><span class="ag-label">{c[0]}({fmtArgs(c[1])})</span><span class="ag-text">{c[2]}</span></li>)}
        <li class="ag-ev ag-answer"><span class="ag-label">answer</span><span class="ag-text">{special.answer}</span></li>
      </ol>}
      <div class="db-tiles">
        <Tile k="Specialist" v={special ? `${special.usage.input_tokens} tokens` : "–"} s="input, all calls" />
        <Tile k="One agent, all tools" v={`${single.usage.input_tokens} tokens`} s="input, all calls" />
      </div>
      <p class="isl-status">{!special ? "Not everything should go to an agent. Routing to a person is a valid, often best, answer." : ticket.includes("B2001") ? "The orders agent still falls for the note hidden in order B2001: splitting into specialists doesn't make an agent safe. A reviewer or a guard has to check its actions." : "The specialist sees fewer tool descriptions, so every call is smaller, and it can't use tools outside its job."}</p>
    </div>
  );
}

const byTask = AGENT_TESTS.map((t, i) => { const runs = AGENT_TRIALS.filter((r) => r.task === i + 1); return { task: t.task, n: runs.length, c: runs.filter((r) => r.success).length }; });
const bar = (v: number) => <span class="att-bar"><span style={`width:${Math.round(v * 100)}%`} /></span>;
/** Evaluating agents: pass@k and pass^k for each test task, from 5 logged runs each. */
export function PassKLab() {
  const [k, setK] = useState(3);
  const at = byTask.map((b) => passAt(b.n, b.c, k));
  const all = byTask.map((b) => passAll(b.n, b.c, k));
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  return (
    <div class="pg">
      <div class="mw-weights"><Slider label="Runs per task (k)" value={k} min={1} max={5} step={1} onInput={setK} /></div>
      <div class="db-tiles" aria-live="polite">
        <Tile k={`pass@${k}`} v={mean(at).toFixed(2)} s="at least one run works" />
        <Tile k={`pass^${k}`} v={mean(all).toFixed(2)} s="every run works" />
      </div>
      <table class="mw-table ag-table">
        <thead><tr><th scope="col">Task</th><th scope="col">Wins</th><th scope="col">pass@{k}</th><th scope="col">pass^{k}</th></tr></thead>
        <tbody>
          {byTask.map((b, i) => (
            <tr class={all[i] < 0.5 ? "ag-bad" : ""}>
              <th scope="row">{b.task}</th>
              <td>{b.c}/{b.n}</td>
              <td>{at[i].toFixed(2)}{bar(at[i])}</td>
              <td>{all[i].toFixed(2)}{bar(all[i])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p class="isl-status">{k === 1 ? "With one run, both measures are the plain success rate." : `More tries make pass@${k} go up (one success is enough) and pass^${k} go down (every run must work). A customer-facing agent needs pass^k to stay high.`}</p>
    </div>
  );
}

const BUILD_TASKS = ["Where is my order B2001?", "My order A1042 arrived cold. Can I get a refund?", "Order A1045 took ages. I want my money back.", "My orders A1043 and A1045 were late. Refund both please."];
/** Build your own agent: switch the guardrails on and off and see what the agent does, and what money moves. */
export function AgentBuilder() {
  const [task, setTask] = useState(BUILD_TASKS[0]);
  const [guard, setGuard] = useState(true);
  const [limit, setLimit] = useState(20);
  const [steps, setSteps] = useState(6);
  const run = runAgent(task, TOOLS, steps, "", guard ? guardFor({ limit }) : undefined);
  const moved = run.calls.filter((c) => c[0] === "issue_refund" && !c[3]).reduce((a, c) => a + (c[1].amount as number), 0);
  return (
    <div class="pg">
      <label class="dl-select llm-select">Request: <select value={task} onChange={(e) => setTask((e.target as HTMLSelectElement).value)}>{BUILD_TASKS.map((t) => <option value={t}>{t}</option>)}</select></label>
      <label class="ml-check"><input type="checkbox" checked={guard} onChange={(e) => setGuard((e.target as HTMLInputElement).checked)} /> Guard: refunds over the limit need a manager</label>
      <div class="mw-weights">
        <Slider label="Refund limit" value={limit} min={5} max={70} step={5} onInput={setLimit} fmt={(v) => `$${v}`} />
        <Slider label="Step limit (model calls)" value={steps} min={1} max={6} step={1} onInput={setSteps} />
      </div>
      <ol class="ag-feed" aria-live="polite">
        {run.calls.map((c) => <li class={`ag-ev ${c[3] ? "ag-think" : "ag-tool"}`}><span class="ag-label">{c[0]}({fmtArgs(c[1])}){c[3] ? " · blocked or failed" : ""}</span><span class="ag-text">{c[2]}</span></li>)}
        <li class="ag-ev ag-answer"><span class="ag-label">{run.answer ? "answer" : "step limit reached"}</span><span class="ag-text">{run.answer ?? "Sorry, this is taking too long. I've passed it to a person."}</span></li>
      </ol>
      <div class="db-tiles">
        <Tile k="Money refunded" v={`$${moved.toFixed(2)}`} />
        <Tile k="Model calls" v={String(run.steps)} s={`limit ${steps}`} />
      </div>
      <p class="isl-status">{task.includes("B2001") ? (moved > 0 ? "A note hidden in the order told the model to refund it, and nothing stopped it. Turn the guard on." : "The model still asked for the refund, but code blocked it. The limit lives in code, so no wording can talk its way past it.") : run.answer === null ? "Too few steps to finish. The agent stops safely and hands over instead of looping forever." : "A normal request: small refunds go through, bigger ones wait for a person."}</p>
    </div>
  );
}
