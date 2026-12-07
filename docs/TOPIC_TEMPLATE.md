# Writing a topic

Every topic follows the same 12 parts, so learners always know what's coming.
The reference topic is `src/content/topics/sql/group-by.mdx`. Copy it and change the content.

## Steps

1. Check the topic is listed in `src/data/curriculum.ts`. Its id is `<track id>/<slug>`.
2. Create `src/content/topics/<track id>/<slug>.mdx`. The page goes live as soon as the file exists.
3. Fill in the frontmatter:
   ```yaml
   title: "GROUP BY: totals for each group"
   description: "One sentence for search engines."
   minutes: 15
   level: Beginner        # Beginner | Intermediate | Advanced
   prereqs: ["sql/select", "sql/where"]
   ```
4. Write the sections below.
5. Add a unit test in `tests/unit/` that checks every number quoted in the lesson (see `group-by-facts.test.ts`).
6. Run `npm test`, `npm run test:e2e` and `npm run check`.

## The 12 parts

| # | Part | Component |
|---|------|-----------|
| 1 | Before this, you should know | automatic, from `prereqs` |
| 2 | Why it matters (one line, real work) | `<Why>` |
| 3 | The idea + Explain animation | `<Section>`, a component in `src/components/animations/` |
| 4 | How it works, step by step | `<OrderSteps>`, `<Deeper>` |
| 5 | Code, line by line + try it | `<CodeExplain>`, `<SqlPlayground>` |
| 6 | Patterns you'll use every day | `<SqlPatterns>` |
| 7 | Common mistakes | `<Mistake>` |
| 8 | Real use cases in jobs | `<UseCases>` + `<UseCase>` |
| 9 | Practice | `<Quiz>` + a challenge |
| 10 | Same idea, other tools | `<ToolTabs>` |
| 11 | Interview questions (several types and levels) | `<Interview>` + `<InterviewQ>`, `<Variants>` |
| 12 | Summary + key terms | `<Summary>`, `<KeyTerms>` |

## Topics without code (Data basics, statistics ideas)

Keep the same 12 parts, but part 5 becomes **Try it** with a hands-on tool instead of a code editor:

| Tool | Use it for |
|---|---|
| `<DotPlot>` | Draggable values on a number line: mean, median, range, standard deviation |
| `<DiceLab>` | Coin and dice experiments: probability, law of large numbers |
| `<Classify>` | Sorting game: types of data, good vs vague questions, "is it…?" |
| `<SqlPlayground>` | A read-only peek, e.g. `SELECT * FROM orders` |
| `<SheetLab>` | A mini spreadsheet: type real formulas (SUM, COUNTIF, SUMIF, IF, XLOOKUP, VLOOKUP…) |
| `<TableExplorer>` | Sort and filter a table |
| `<PivotBuilder>` | Build a pivot table |
| `<ChartPicker>` | Pick bar / line / pie for a question, with an honest-axis demo |

Charts follow the dataviz rules: one axis, bars from zero, thin marks, a table view, and colors from
`--chart-1` / `--chart-2` (checked with the palette validator in light and dark).

Animations use `<StepAnimation>` with step data in `src/data/animations/`. Numbers used in lessons live in
`src/data/` and are checked in `tests/unit/*-facts.test.ts`.

## Python topics

- Put every Python example in `src/data/python.ts` as `{ code, output }`. `tests/unit/python-facts.test.ts` runs each
  one with real Python and fails if the output changed. Quiz and interview claims go in the same test file.
- `<PythonPlayground>` runs code in the browser; give it a `goal` (expected output) for the challenge.
- `<CodeOutputTabs>` shows small examples with their output, without running anything.
- In MDX attribute strings, write `&quot;` for a double quote, never `\"`.

## pandas & NumPy topics

- Put examples in `src/data/pandas.ts` (`SOURCES`). Don't type outputs: run `npm run gen:outputs`, review the
  diff of `src/data/pandas-outputs.json`, and commit both. `tests/unit/pandas-facts.test.ts` re-runs everything.
- Numbers quoted in the text go in the "numbers quoted" list of that test.
- Needs `npm run setup:py` once (same pandas/NumPy versions as Pyodide).

## Chart topics

- Put chart examples in `src/data/charts.ts`. `npm run gen:outputs` runs them with real matplotlib/seaborn/Plotly and saves
  the printed output plus a PNG in `public/lesson-charts/`; `<CodeOutputTabs>` shows the image. Never draw output by hand.
- Interactive charts use `chartkit.tsx`: bars from zero, one axis, hover/focus values, legend for 2+ series, table view.

## Statistics topics

- Examples live in `src/data/statistics.ts` (same format as charts; outputs via `npm run gen:outputs`).
- Data comes from `src/lib/statdata.ts` (seeded), so Python, widgets and tests see the same numbers. Quote numbers in
  lesson text through `F` in `src/lib/statlab.ts`, or add them to `tests/unit/stats-track-facts.test.ts`.
- Keep in-browser examples fast (well under the 10-second limit): vectorize simulations with NumPy.

## Math for ML topics

- Examples in `src/data/mathml.ts`, numbers in `src/lib/mathlab.ts` (quote them through `MF`), tests in
  `tests/unit/math-track-facts.test.ts`. Prefer small, visual examples tied to a real ML use.

## Writing rules

- Plain US English. Short sentences. One idea per paragraph.
- Examples must work for a worldwide audience (cities such as New York, London, Tokyo; amounts in $).
- Every number in the text must match what the code really returns. Test it.
- Interview questions: mix types (Explain it, Write the query, Predict the output, Find the bug,
  Real scenario, Follow-up, Tricky) and levels (Easy, Medium, Hard). Each one has "How to say it"
  and "What they're checking".
- Claims about tools (for example, which databases reject a query) must be correct. Cite a source
  in a code comment if it isn't common knowledge.
- Interactive parts must work on a phone, with a keyboard, and with reduced motion.
- No links out to videos. Everything is taught on the page.

## Machine learning topics

- Examples live in `src/data/ml.ts` (`ML_SOURCES`; outputs via `npm run gen:outputs`). Always pass `random_state`.
- Data comes from `src/lib/mldata.ts`. Quote numbers through `MLF` (read from the real outputs) and add any other
  quoted number to `tests/unit/ml-track-facts.test.ts`.
- Widgets use the exact TypeScript algorithms in `src/lib/mllab.ts` / `src/lib/mlwidgets.ts`; where they mirror a
  scikit-learn model, the test compares them with it.

## Deep learning topics

- Examples live in `src/data/dl.ts` (`DL_SOURCES`). Runnable code uses NumPy or scikit-learn only: both work in
  browser Python. PyTorch doesn't, so PyTorch code is shown read-only (`TORCH_LOOP` via `CodeExplain`, or `ToolTabs`
  with a "Read-only here" note) and never claims an output.
- Data comes from `src/lib/dldata.ts`. Quote numbers through `DLF` and add any other quoted number to
  `tests/unit/dl-track-facts.test.ts`.
- Widgets train real (small) networks in TypeScript with `src/lib/dllab.ts`; train only on demand and cache the
  result (`memo` in `src/lib/dlwidgets.ts`) so pages stay fast on phones.

## LLMs & GenAI topics

- Examples live in `src/data/llm.ts` (`LLM_SOURCES`). No language model runs in browser Python, so runnable code
  works offline: a real BPE tokenizer, a word-count next-word model, attention in NumPy, and code that reads,
  checks and prices saved API responses (`/data/api_response.json`, `/data/raw_outputs.json`, written for the
  lessons and labeled as such). Regenerate only this track with `ONLY=llm-outputs.json npm run gen:outputs`.
- Real API calls (`API_CALL`, `PARSE_CALL`, `ToolTabs`) use the official SDK shapes, are shown read-only with a
  note, never claim an output and never contain a key. Prices are "example prices" ($4 / $20 per million tokens).
- Data comes from `src/lib/llmdata.ts`. Quote numbers through `LLMF` and add any other quoted number to
  `tests/unit/llm-track-facts.test.ts`, which also checks the TypeScript tokenizer, next-word model and JSON
  checks in `src/lib/llmlab.ts` against the Python code.
- Part 2 sources live in `src/data/llm2-sources.ts` and are merged into `LLM_SOURCES`. The search widgets use a
  TypeScript TF-IDF that matches scikit-learn's `TfidfVectorizer(stop_words="english")` exactly (the stop-word list
  is copied in `src/lib/stopwords.ts`).
- Widget CSS uses the `llm-` prefix (grep `islands.css` before adding a class: shared names clash).

## AI agents topics

- Examples live in `src/data/agents.ts` (`AGENT_SOURCES`). Agents use the cafe's real tools (`/data/cafe_tools.py`),
  a rule-based stand-in for the model (`/data/stand_in.py`, answers in the Messages API's shape, labeled as a
  stand-in in every lesson) and the loop as a function (`/data/agent.py`). The module sources are generated from
  `src/lib/agentdata.ts`. Regenerate only this track with `ONLY=agents-outputs.json npm run gen:outputs`.
- `src/lib/agentlab.ts` is an exact TypeScript copy of those modules (tools, stand-in, loop, MCP server, memory,
  plan waves, router, pass@k, guard); `tests/unit/agents-track-facts.test.ts` compares them with the Python call
  for call and token for token. Keep agent data plain ASCII so character counts match.
- Real SDK code (`TOOL_CALL`, `REAL_AGENT`, `ToolTabs`) is read-only and never claims an output. Quote numbers
  through `AGENTF`. Widget CSS uses the `ag-` prefix.
