/**
 * A small spreadsheet formula engine for lessons. It supports the formulas beginners meet first:
 * arithmetic, comparisons, text joining (&), cell references and ranges, and the functions
 * SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, COUNTIF, SUMIF, AVERAGEIF, IF, ROUND, XLOOKUP, VLOOKUP.
 * Errors use the same codes as Excel and Google Sheets (#NAME?, #VALUE!, #DIV/0!, #N/A).
 */

export type Scalar = number | string | boolean | null;
export class SheetError {
  constructor(public code: "#NAME?" | "#VALUE!" | "#DIV/0!" | "#N/A" | "#ERROR!", public why: string) {}
}
export type Value = Scalar | SheetError;
type RangeVal = { range: Scalar[][] };
type Val = Value | RangeVal;

export type Grid = Record<string, Scalar>;

const colNum = (c: string) => c.toUpperCase().split("").reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
const colName = (n: number): string => (n <= 0 ? "" : colName(Math.floor((n - 1) / 26)) + String.fromCharCode(65 + ((n - 1) % 26)));
export const cellName = (col: number, row: number) => `${colName(col)}${row}`;
export function parseRef(ref: string): { col: number; row: number } {
  const m = ref.toUpperCase().replace(/\$/g, "").match(/^([A-Z]+)(\d+)$/)!;
  return { col: colNum(m[1]), row: Number(m[2]) };
}
/** All cell names inside a range like "D2:D9". */
export function rangeCells(a: string, b: string): string[][] {
  const p = parseRef(a), q = parseRef(b);
  const rows: string[][] = [];
  for (let r = Math.min(p.row, q.row); r <= Math.max(p.row, q.row); r++) {
    const row: string[] = [];
    for (let c = Math.min(p.col, q.col); c <= Math.max(p.col, q.col); c++) row.push(cellName(c, r));
    rows.push(row);
  }
  return rows;
}

// ---------- tokenizer ----------
type Tok = { t: "num" | "str" | "ref" | "range" | "name" | "op" | "(" | ")" | "," | "bool"; v: string };
function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  const re = /\s*(?:(\d+(?:\.\d+)?)|"((?:[^"]|"")*)"|(\$?[A-Za-z]{1,3}\$?\d+:\$?[A-Za-z]{1,3}\$?\d+)|(\$?[A-Za-z]{1,3}\$?\d+)(?![A-Za-z0-9_(])|(TRUE|FALSE)(?![A-Za-z0-9_(])|([A-Za-z_][A-Za-z0-9_.]*)|(<=|>=|<>|[-+*/^&=<>])|([(),;]))/iy;
  let i = 0;
  while (i < src.length) {
    if (/^\s*$/.test(src.slice(i))) break;
    re.lastIndex = i;
    const m = re.exec(src);
    if (!m) throw new SheetError("#ERROR!", `I couldn't read the formula near "${src.slice(i).trim().slice(0, 8)}".`);
    i = re.lastIndex;
    if (m[1] !== undefined) out.push({ t: "num", v: m[1] });
    else if (m[2] !== undefined) out.push({ t: "str", v: m[2].replace(/""/g, '"') });
    else if (m[3]) out.push({ t: "range", v: m[3] });
    else if (m[4]) out.push({ t: "ref", v: m[4] });
    else if (m[5]) out.push({ t: "bool", v: m[5].toUpperCase() });
    else if (m[6]) out.push({ t: "name", v: m[6].toUpperCase() });
    else if (m[7]) out.push({ t: "op", v: m[7] });
    else if (m[8]) out.push({ t: m[8] === ";" ? "," : (m[8] as "(" | ")" | ","), v: m[8] });
  }
  return out;
}

// ---------- parser (to a tiny AST) ----------
type Node =
  | { k: "num"; v: number } | { k: "str"; v: string } | { k: "bool"; v: boolean }
  | { k: "ref"; v: string } | { k: "range"; a: string; b: string }
  | { k: "bin"; op: string; l: Node; r: Node } | { k: "neg"; e: Node }
  | { k: "call"; name: string; args: Node[] };

function parse(tokens: Tok[]): Node {
  let p = 0;
  const peek = () => tokens[p];
  const eat = (t?: string, v?: string) => {
    const tk = tokens[p];
    if (!tk || (t && tk.t !== t) || (v && tk.v !== v)) throw new SheetError("#ERROR!", v ? `Expected "${v}" here. Check your brackets and commas.` : "The formula ends too early.");
    p++;
    return tk;
  };
  const binary = (next: () => Node, ops: string[]) => (): Node => {
    let l = next();
    while (peek()?.t === "op" && ops.includes(peek().v)) { const op = eat().v; l = { k: "bin", op, l, r: next() }; }
    return l;
  };
  const primary = (): Node => {
    const tk = peek();
    if (!tk) throw new SheetError("#ERROR!", "The formula ends too early.");
    if (tk.t === "op" && tk.v === "-") { eat(); return { k: "neg", e: primary() }; }
    if (tk.t === "op" && tk.v === "+") { eat(); return primary(); }
    if (tk.t === "num") { eat(); return { k: "num", v: Number(tk.v) }; }
    if (tk.t === "str") { eat(); return { k: "str", v: tk.v }; }
    if (tk.t === "bool") { eat(); return { k: "bool", v: tk.v === "TRUE" }; }
    if (tk.t === "ref") { eat(); return { k: "ref", v: tk.v.toUpperCase().replace(/\$/g, "") }; }
    if (tk.t === "range") { eat(); const [a, b] = tk.v.toUpperCase().replace(/\$/g, "").split(":"); return { k: "range", a, b }; }
    if (tk.t === "(") { eat(); const e = expr(); eat(")", ")"); return e; }
    if (tk.t === "name") {
      eat();
      if (peek()?.t !== "(") throw new SheetError("#NAME?", `"${tk.v}" isn't a cell or a function. Text needs double quotes, like "${tk.v.charAt(0) + tk.v.slice(1).toLowerCase()}".`);
      eat("(");
      const args: Node[] = [];
      if (peek()?.t !== ")") { args.push(expr()); while (peek()?.t === ",") { eat(); args.push(expr()); } }
      eat(")", ")");
      return { k: "call", name: tk.v, args };
    }
    throw new SheetError("#ERROR!", `Unexpected "${tk.v}".`);
  };
  const power = binary(primary, ["^"]);
  const term = binary(power, ["*", "/"]);
  const add = binary(term, ["+", "-"]);
  const concat = binary(add, ["&"]);
  const expr = binary(concat, ["=", "<>", "<", ">", "<=", ">="]);
  const tree = expr();
  if (p < tokens.length) throw new SheetError("#ERROR!", `Unexpected "${tokens[p].v}". Is a comma or bracket missing?`);
  return tree;
}

// ---------- evaluation ----------
const isErr = (v: unknown): v is SheetError => v instanceof SheetError;
const isRange = (v: Val): v is RangeVal => typeof v === "object" && v !== null && "range" in v;
const flat = (v: Val): Value[] => (isRange(v) ? v.range.flat() : [v]);

function toNum(v: Value): number | SheetError {
  if (isErr(v)) return v;
  if (v === null || v === "") return 0;
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : new SheetError("#VALUE!", `"${v}" is text, so it can't be used in math.`);
}
const toText = (v: Scalar) => (v === null ? "" : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : String(v));

function compare(a: Value, b: Value, op: string): boolean {
  const norm = (x: Value) => (typeof x === "string" ? x.toLowerCase() : x === null ? 0 : x);
  const x = norm(a), y = norm(b);
  switch (op) {
    case "=": return x === y;
    case "<>": return x !== y;
    case "<": return (x as number) < (y as number);
    case ">": return (x as number) > (y as number);
    case "<=": return (x as number) <= (y as number);
    default: return (x as number) >= (y as number);
  }
}

/** Criteria like ">100", "London", "<>Tea", 5, used by COUNTIF/SUMIF/AVERAGEIF. */
function matcher(crit: Value): (v: Scalar) => boolean {
  if (typeof crit === "number") return (v) => v === crit;
  const s = toText(crit as Scalar);
  const m = s.match(/^(<=|>=|<>|<|>|=)?(.*)$/)!;
  const op = m[1] ?? "=", raw = m[2];
  const num = raw !== "" && Number.isFinite(Number(raw)) ? Number(raw) : null;
  return (v) => {
    if (num !== null) return typeof v === "number" && compare(v, num, op);
    if (op === "=" || op === "<>") return compare(toText(v).toLowerCase(), raw.toLowerCase(), op);
    return false;
  };
}

const nums = (vals: Value[]) => vals.filter((v): v is number => typeof v === "number");
const firstErr = (vals: Value[]) => vals.find(isErr);

type Ctx = { grid: Grid; seen: Set<string> };

function cellValue(name: string, ctx: Ctx): Value {
  const raw = ctx.grid[name] ?? null;
  if (typeof raw === "string" && raw.startsWith("=")) {
    if (ctx.seen.has(name)) return new SheetError("#ERROR!", `${name} refers to itself (a circular reference).`);
    const seen = new Set(ctx.seen).add(name);
    return evaluate(raw, ctx.grid, seen);
  }
  return raw;
}

function ev(n: Node, ctx: Ctx): Val {
  switch (n.k) {
    case "num": case "str": case "bool": return n.v;
    case "ref": return cellValue(n.v, ctx);
    case "range": return { range: rangeCells(n.a, n.b).map((row) => row.map((c) => { const v = cellValue(c, ctx); return isErr(v) ? null : v; })) };
    case "neg": { const v = ev(n.e, ctx); if (isRange(v)) return new SheetError("#VALUE!", "A range can't be used here."); const x = toNum(v); return isErr(x) ? x : -x; }
    case "bin": {
      const l = ev(n.l, ctx), r = ev(n.r, ctx);
      if (isRange(l) || isRange(r)) return new SheetError("#VALUE!", "A range like D2:D9 needs a function around it, such as SUM(D2:D9).");
      if (isErr(l)) return l; if (isErr(r)) return r;
      if (n.op === "&") return toText(l) + toText(r);
      if (["=", "<>", "<", ">", "<=", ">="].includes(n.op)) return compare(l, r, n.op);
      const a = toNum(l), b = toNum(r);
      if (isErr(a)) return a; if (isErr(b)) return b;
      if (n.op === "+") return a + b;
      if (n.op === "-") return a - b;
      if (n.op === "*") return a * b;
      if (n.op === "^") return a ** b;
      return b === 0 ? new SheetError("#DIV/0!", "You divided by zero (or by an empty cell).") : a / b;
    }
    case "call": return call(n.name, n.args, ctx);
  }
}

function call(name: string, args: Node[], ctx: Ctx): Val {
  const vals = () => args.map((a) => ev(a, ctx));
  const need = (min: number, max = min) => {
    if (args.length < min || args.length > max) throw new SheetError("#ERROR!", `${name} needs ${min === max ? min : `${min} to ${max}`} input${max === 1 ? "" : "s"}, separated by commas.`);
  };
  switch (name) {
    case "SUM": case "AVERAGE": case "MIN": case "MAX": case "COUNT": {
      if (!args.length) throw new SheetError("#ERROR!", `${name} needs a range, like ${name}(D2:D9).`);
      const all = vals().flatMap((v) => (isRange(v) ? nums(v.range.flat()) : [v]));
      const e = firstErr(all); if (e) return e;
      const ns = all.map((v) => (typeof v === "number" ? v : toNum(v))).filter((v): v is number => typeof v === "number");
      if (name === "COUNT") return ns.length;
      if (name === "SUM") return ns.reduce((a, b) => a + b, 0);
      if (name === "AVERAGE") return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : new SheetError("#DIV/0!", "There are no numbers to average.");
      if (!ns.length) return 0;
      return name === "MIN" ? Math.min(...ns) : Math.max(...ns);
    }
    case "COUNTA": return vals().flatMap(flat).filter((v) => v !== null && v !== "").length;
    case "COUNTIF": {
      need(2);
      const [r, c] = vals();
      if (!isRange(r)) return new SheetError("#VALUE!", "COUNTIF's first input must be a range, like B2:B9.");
      const m = matcher(c as Value);
      return r.range.flat().filter(m).length;
    }
    case "SUMIF": case "AVERAGEIF": {
      need(2, 3);
      const [r, c, s] = vals();
      const sumR = s ?? r;
      if (!isRange(r) || !isRange(sumR)) return new SheetError("#VALUE!", `${name} needs ranges, like ${name}(B2:B9, "London", D2:D9).`);
      const m = matcher(c as Value);
      const keys = r.range.flat(), sv = sumR.range.flat();
      const picked = nums(keys.map((k, i) => (m(k) ? sv[i] : null)));
      if (name === "SUMIF") return picked.reduce((a, b) => a + b, 0);
      return picked.length ? picked.reduce((a, b) => a + b, 0) / picked.length : new SheetError("#DIV/0!", "No rows matched, so there's nothing to average.");
    }
    case "IF": {
      need(2, 3);
      const t = ev(args[0], ctx);
      if (isRange(t)) return new SheetError("#VALUE!", "IF needs one test, not a whole range.");
      if (isErr(t)) return t;
      const truthy = typeof t === "string" ? new SheetError("#VALUE!", "IF's test should be true or false, like D2>100.") : Boolean(t);
      if (isErr(truthy)) return truthy;
      return truthy ? ev(args[1], ctx) : args[2] ? ev(args[2], ctx) : false;
    }
    case "ROUND": {
      need(1, 2);
      const [v, d] = vals().map((x) => (isRange(x) ? new SheetError("#VALUE!", "ROUND needs one number.") : toNum(x)));
      if (isErr(v)) return v;
      const digits = d === undefined ? 0 : d; if (isErr(digits)) return digits;
      const f = 10 ** digits;
      return Math.round(v * f + Math.sign(v) * Number.EPSILON) / f;
    }
    case "XLOOKUP": {
      need(3, 4);
      const [key, look, ret, notFound] = vals();
      if (!isRange(look) || !isRange(ret)) return new SheetError("#VALUE!", "XLOOKUP needs: what to find, where to look, what to return. The last two are ranges.");
      const lk = look.range.flat(), rt = ret.range.flat();
      const i = lk.findIndex((v) => compare(v, key as Value, "="));
      if (i < 0) return notFound !== undefined && !isRange(notFound) ? notFound : new SheetError("#N/A", `"${toText(key as Scalar)}" wasn't found in the lookup range.`);
      return rt[i] ?? null;
    }
    case "VLOOKUP": {
      need(3, 4);
      const [key, table, colIdx, approx] = vals();
      if (!isRange(table)) return new SheetError("#VALUE!", "VLOOKUP's second input must be a table range, like G2:H5.");
      const ci = toNum(colIdx as Value);
      if (isErr(ci)) return ci;
      if (approx !== false && approx !== 0) return new SheetError("#N/A", "Add FALSE as the 4th input for an exact match. Without it, VLOOKUP guesses and needs sorted data.");
      const row = table.range.find((r) => compare(r[0], key as Value, "="));
      if (!row) return new SheetError("#N/A", `"${toText(key as Scalar)}" wasn't found in the first column.`);
      return row[ci - 1] ?? new SheetError("#VALUE!", "The column number is bigger than the table.");
    }
    default:
      return new SheetError("#NAME?", `There's no function called ${name}. Check the spelling.`);
  }
}

/** Evaluate a cell's content. Text that doesn't start with "=" is a plain value. */
export function evaluate(src: string, grid: Grid, seen = new Set<string>()): Value {
  const s = src.trim();
  if (!s.startsWith("=")) return s === "" ? null : Number.isFinite(Number(s)) ? Number(s) : s;
  try {
    const v = ev(parse(tokenize(s.slice(1))), { grid, seen });
    if (isRange(v)) return new SheetError("#VALUE!", "A range like D2:D9 needs a function around it, such as SUM(D2:D9).");
    return v;
  } catch (e) {
    if (e instanceof SheetError) return e;
    throw e;
  }
}

/** The cells a formula reads, for highlighting. */
export function referencedCells(src: string): string[] {
  if (!src.trim().startsWith("=")) return [];
  try {
    return tokenize(src.trim().slice(1)).flatMap((t) => {
      if (t.t === "ref") return [t.v.toUpperCase().replace(/\$/g, "")];
      if (t.t === "range") { const [a, b] = t.v.toUpperCase().replace(/\$/g, "").split(":"); return rangeCells(a, b).flat(); }
      return [];
    });
  } catch { return []; }
}

export function display(v: Value): string {
  if (v instanceof SheetError) return v.code;
  if (v === null) return "";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
  return v;
}
