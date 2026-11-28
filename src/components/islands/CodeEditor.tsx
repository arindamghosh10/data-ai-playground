import { highlight, type Lang } from "../../lib/highlight";
import "./islands.css";

interface Props {
  value: string;
  onChange: (v: string) => void;
  onRun?: () => void;
  lang: Lang;
  label: string;
  errorLine?: number | null;
}

/** A plain textarea over highlighted code. Tab inserts spaces; Ctrl/Cmd+Enter runs. */
export default function CodeEditor({ value, onChange, onRun, lang, label, errorLine }: Props) {
  function onKey(e: KeyboardEvent) {
    const ta = e.target as HTMLTextAreaElement;
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      onRun?.();
    } else if (e.key === "Tab" && !e.shiftKey && lang === "python") {
      // Python needs indentation; insert 4 spaces. (Shift+Tab or Esc then Tab leaves the editor.)
      e.preventDefault();
      const { selectionStart: s, selectionEnd: end } = ta;
      const next = value.slice(0, s) + "    " + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => ta.setSelectionRange(s + 4, s + 4));
    }
  }
  const lines = value.split("\n");
  const html = lines.map((l, i) => (errorLine === i + 1 ? `<span class="ed-err">${highlight(l, lang) || " "}</span>` : highlight(l, lang))).join("\n") + "\n";
  return (
    <div class="pg-scroll">
      <div class="pg-editor">
        <pre aria-hidden="true"><code dangerouslySetInnerHTML={{ __html: html }} /></pre>
        <textarea
          aria-label={label}
          spellcheck={false}
          wrap="off"
          autocapitalize="off"
          autocomplete="off"
          value={value}
          onInput={(e) => onChange((e.target as HTMLTextAreaElement).value)}
          onKeyDown={onKey}
        />
      </div>
    </div>
  );
}
