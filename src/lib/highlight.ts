/** Tiny, dependency-free syntax highlighter for the code shown in lessons (SQL and Python). */

export type Lang = "sql" | "python" | "text";

const SQL_KW = new Set(
  "select from where group by order having limit as and or not in is null join left right inner outer full on with desc asc distinct case when then else end over partition union all insert into values create table update set delete like between exists cross".split(" "),
);
const PY_KW = new Set(
  "def return if elif else for while in import from as with class try except finally raise lambda and or not is none true false pass break continue yield print".split(" "),
);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const TOKEN = /(--[^\n]*|#[^\n]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)(\s*\()?/g;

export function highlight(code: string, lang: Lang = "sql"): string {
  if (lang === "text") return esc(code);
  const kws = lang === "sql" ? SQL_KW : PY_KW;
  let out = "";
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const [whole, comment, str, num, word, paren] = m;
    const i = m.index ?? 0;
    out += esc(code.slice(last, i));
    last = i + whole.length;
    // "--" is a comment only in SQL, "#" only in Python.
    if (comment && ((lang === "sql" && comment.startsWith("--")) || (lang === "python" && comment.startsWith("#")))) {
      out += `<span class="tk-cm">${esc(comment)}</span>`;
    } else if (comment) {
      out += esc(comment);
    } else if (str) out += `<span class="tk-str">${esc(str)}</span>`;
    else if (num) out += `<span class="tk-num">${num}</span>`;
    else if (word) {
      const lw = word.toLowerCase();
      if (kws.has(lw) && !(paren && lang === "python" && lw === "print")) out += `<span class="tk-kw">${esc(word)}</span>${paren ? esc(paren) : ""}`;
      else if (paren) out += `<span class="tk-fn">${esc(word)}</span>${esc(paren)}`;
      else out += esc(word);
    }
  }
  return out + esc(code.slice(last));
}
