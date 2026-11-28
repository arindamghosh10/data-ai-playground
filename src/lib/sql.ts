/**
 * Runs real SQL in the browser with sql.js (SQLite compiled to WebAssembly, ~1 MB).
 * The engine is downloaded only the first time a learner presses Run.
 */
import type { Database, SqlJsStatic } from "sql.js";

export interface QueryResult {
  columns: string[];
  rows: (string | number | null)[][];
}

let enginePromise: Promise<SqlJsStatic> | null = null;

export function loadEngine(): Promise<SqlJsStatic> {
  if (!enginePromise) {
    enginePromise = (async () => {
      const [{ default: initSqlJs }, { default: wasmUrl }] = await Promise.all([
        import("sql.js"),
        import("sql.js/dist/sql-wasm.wasm?url"),
      ]);
      return initSqlJs({ locateFile: () => wasmUrl });
    })();
    enginePromise.catch(() => (enginePromise = null));
  }
  return enginePromise;
}

/** Run `query` on a fresh database built from `setup`. Returns the last statement's result. */
export function runOn(SQL: SqlJsStatic, setup: string, query: string): QueryResult {
  const db: Database = new SQL.Database();
  try {
    db.run(setup);
    const res = db.exec(query);
    const last = res[res.length - 1];
    if (!last) return { columns: [], rows: [] };
    return { columns: last.columns, rows: last.values as QueryResult["rows"] };
  } finally {
    db.close();
  }
}

export async function runQuery(setup: string, query: string): Promise<QueryResult> {
  return runOn(await loadEngine(), setup, query);
}

/** Turn SQLite's error messages into plain-English hints for beginners. */
export function friendlyError(message: string): string {
  const m = message.replace(/^Error:\s*/, "");
  if (/no such table: (\w+)/i.test(m)) return `There's no table called "${m.match(/no such table: (\w+)/i)![1]}". Check the spelling of the name after FROM.`;
  if (/no such column: ([\w.]+)/i.test(m)) return `There's no column called "${m.match(/no such column: ([\w.]+)/i)![1]}". Check the spelling, or look at the table above for the column names.`;
  if (/near "(.+?)": syntax error/i.test(m)) return `Something is wrong near "${m.match(/near "(.+?)": syntax error/i)![1]}". Look for a missing comma, a typo in a keyword, or keywords in the wrong order.`;
  if (/incomplete input/i.test(m)) return "The query ends too early. Did you forget a closing bracket or part of a clause?";
  if (/NOT NULL constraint failed: ([\w.]+)/i.test(m)) return `Refused: ${m.match(/NOT NULL constraint failed: ([\w.]+)/i)![1]} can't be empty (NOT NULL). The rule protected your data.`;
  if (/CHECK constraint failed/i.test(m)) return "Refused: a value broke a CHECK rule on this table (for example a price of 0). The rule protected your data.";
  if (/UNIQUE constraint failed: ([\w.]+)/i.test(m)) return `Refused: ${m.match(/UNIQUE constraint failed: ([\w.]+)/i)![1]} must be unique, and that value already exists.`;
  if (/table (\w+) already exists/i.test(m)) return `A table called ${m.match(/table (\w+) already exists/i)![1]} already exists. Each run starts fresh, so create it once per run.`;
  if (/misuse of aggregate/i.test(m)) return "You used SUM, COUNT or another aggregate where it isn't allowed. To filter on a total, use HAVING instead of WHERE.";
  return m;
}
