# Progress

## Done
- Course structure agreed: home with two doors (guided road / full library), 20 tracks, 155 topics, 5 career goals.
- Topic format agreed: 12 parts, including interview questions of several types and levels.
- Look agreed: blue + amber, Plus Jakarta Sans / Inter / JetBrains Mono, light and dark themes, no avatar.
- Site foundation built: Astro + MDX + Preact, home, road, library, topic pages, credits, 404.
- Real SQL in the browser (sql.js), explain-this-line code, query patterns, GROUP BY animation.
- Progress saved in the browser; goal filter on the road; library search.
- Data basics track written (7 topics): What is data?, Rows/columns/tables, Types of data, Asking good questions, Averages & the median, Spread & outliers, Probability by playing. The road now starts at "What is data?".
- New hands-on tools: DotPlot (drag values), DiceLab (coins and dice), Classify (sorting game).
- Spreadsheets track written (5 topics): Formulas, Sorting & filtering, Pivot tables, Lookups, Charts. The road now runs Data basics → Spreadsheets → SQL with no gaps.
- Spreadsheet formula engine (`src/lib/sheet.ts`) and tools: SheetLab, TableExplorer, PivotBuilder, ChartPicker.
- Python in the browser (Pyodide, self-hosted, in a worker with a 10-second limit and beginner-friendly error messages).
- Python track complete (12 topics): Your first program, Variables & types, Strings, Lists & dictionaries, If / else, Loops, Functions, Reading CSV & JSON, Handling errors, Modules & packages, Calling APIs (with a saved response, works offline), Classes.
- Lesson files available to Python at /data/ (orders.csv, cities.json, weather.json).
- SQL track complete (14 topics): SELECT, WHERE, ORDER BY & LIMIT, GROUP BY, HAVING, JOINs, NULLs, CASE WHEN, Dates & times, Subqueries, CTEs, Window functions, Creating tables, Indexes & speed.
- `sales` + `customers` tables (a month of data with deliberate NULLs) and a 100,000-row `events` table for indexes; IndexLab times queries on the learner's device.
- Every animation is checked to fit a phone screen without sideways scrolling.
- pandas & NumPy track complete (9 topics): NumPy arrays, DataFrames, Selecting & filtering, Cleaning messy data, Missing values, groupby, Merging tables, Reshaping, Dates & time series.
- Machine learning track complete (12 topics): what is ML, linear regression, logistic regression, decision trees, random forests & boosting, clustering, overfitting, train/test split, cross-validation, evaluation metrics, feature engineering, scikit-learn pipelines. Data in `src/lib/mldata.ts` (360 loyalty members, 240 store days → `/data/members.csv`, `/data/store_days.csv`); small exact algorithms in `src/lib/mllab.ts` (checked against scikit-learn); 12 widgets in `MLWidgets.tsx` and `MLWidgets2.tsx`. Lesson numbers come from the real outputs through `MLF` in `src/data/ml.ts`.
- Deep learning track complete (9 topics): the neuron, layers, activation functions, gradient descent, backpropagation, training loop, embeddings, CNNs, transformers. Runnable examples use NumPy and scikit-learn; PyTorch (which can't run in browser Python) is shown read-only with line-by-line notes and never claims an output. Data in `src/lib/dldata.ts` (200 iced-drink orders, 300 recipe tastings, 400 baskets → `/data/iced.csv`, `/data/taste.csv`, `/data/baskets.csv`); a small neural-network library in `src/lib/dllab.ts` (forward, backprop, SGD/momentum/Adam, convolution, embeddings, attention; checked against the NumPy code); 9 widgets in `DLWidgets.tsx` and `DLWidgets2.tsx`. Lesson numbers come from the real outputs through `DLF` in `src/data/dl.ts`.
- LLMs & GenAI track complete (12 topics): tokens, attention & the context window, how LLMs are trained, prompting, calling an LLM API, structured outputs, embeddings & vector search, RAG, fine-tuning vs RAG, evaluating LLMs, cost & speed, safety & guardrails. Runnable examples work offline (a real BPE tokenizer, a next-word model, attention in NumPy, TF-IDF search with scikit-learn, saved API responses, an eval table, a usage log, support tickets); real SDK calls are read-only. Data in `src/lib/llmdata.ts`, logic in `src/lib/llmlab.ts` (tokenizer, next-word model, JSON checks, TF-IDF search, RAG prompt, decision rule and redaction, all checked against the Python), 12 widgets in `LLMWidgets.tsx` and `LLMWidgets2.tsx`. Lesson numbers come from `LLMF` in `src/data/llm.ts`.
- AI agents track complete (8 topics): what is an agent, tool use, MCP, memory, planning, multi-agent systems, evaluating agents, build your own agent. Runnable examples work offline: the cafe's real tools, a rule-based stand-in for the model that answers in the Messages API's shape, and the real agent loop, MCP server and client, memory, plan ordering, routing, evals and guardrails around it; real SDK calls are read-only. Data and Python modules in `src/lib/agentdata.ts`, an exact TypeScript copy in `src/lib/agentlab.ts` (checked against the Python call for call), 8 widgets in `AgentWidgets.tsx` and `AgentWidgets2.tsx`. Lesson numbers come from `AGENTF` in `src/data/agents.ts`. All 12 main tracks are now built.
- Math for ML track complete (5 topics): vectors, matrices, slopes & derivatives, gradients, probability for ML. Examples in `src/data/mathml.ts`, logic in `src/lib/mathlab.ts`, five widgets in `MathWidgets.tsx` (taste vectors, matrix scorer, derivative explorer, gradient descent lab, Bayes lab).
- Statistics track complete (7 topics): distributions, the normal curve, sampling, confidence intervals, correlation vs causation, hypothesis tests, A/B tests.
- Statistics data is seeded and shared: `src/lib/statdata.ts` makes 600 coffee orders and 30 London days, used by the Python files (`/data/coffee_orders.csv`, `/data/london_days.csv`), the widgets and the tests. Seven new widgets in `StatsWidgets.tsx` (logic in `src/lib/statlab.ts`); chartkit gained Histogram and ScatterChart.
- Charts & storytelling track complete (7 topics): choosing a chart, matplotlib, seaborn, Plotly, honest vs misleading charts, dashboards, telling a story with data.
- matplotlib charts drawn in the browser appear under the code; seaborn installs from a wheel the site serves. Lesson chart images are made by real matplotlib (`npm run gen:outputs` → `public/lesson-charts/`).
- New chart widgets (InteractiveChart, MisleadingLab, DashboardDemo, StoryChart) on a shared `chartkit`.
- pandas examples are run with the same pandas/NumPy versions as Pyodide (.venv-py); outputs saved by `npm run gen:outputs` and re-checked by tests.
- Package downloads (pandas, NumPy) happen before the time limit, show progress, and fail with a clear message.
- Reusable step animation (`StepAnimation`) driven by data in `src/data/animations/`.
- Second dataset (`cities`) for joins; every quoted number checked in `tests/unit/sql-track-facts.test.ts`.
- Tests: unit (course data, highlighter, lesson facts) and Playwright (phone + desktop).

## Next
1. Branch tracks: PySpark & big data, Data engineering, Cloud & tools, MLOps & LLMOps, Specializations, Responsible AI, Projects, Career.
2. After deploying: check that pandas, matplotlib, seaborn, SciPy and scikit-learn (including its digits dataset on /topics/dl/cnns/) download and run in a real browser (couldn't be tested in the sandbox).
3. Choose the name and domain; set `SITE.name` and `site` in `astro.config.mjs`; deploy to Cloudflare Pages.
4. Self-host the fonts (faster on slow networks, no third-party requests).
5. Sitemap and per-topic social images.

## Planned: voice teacher (in scope, details to discuss)
A teacher the learner talks to and learns from by voice.
- Speech-to-text from a free, open-source alternative to Wispr Flow on GitHub (which one: to be chosen together).
- A teacher persona that listens, explains, asks questions and adapts to the learner. (The "no avatar" decision stands unless changed.)
- Must follow the site rules: works on a phone and with a keyboard (typing is always an option), loads only when the learner turns it on, open license recorded in CREDITS, no tracking.

Questions to settle before building:
1. Which GitHub project for speech-to-text, and does it run in the browser or on a server?
2. What powers the teacher's answers (an LLM API needs a small server for the key; the site is static today)?
3. Does the teacher speak back (text-to-speech), and with which voice tool?
4. Where does it live: a "talk to the teacher" button on every lesson, a separate page, or both?
5. Privacy: is audio processed on the device or sent to a server, and is anything stored?
6. Cost: free for learners, or part of what's charged for later?

## Decisions still open
- Name and domain.
- What to charge for later (not before there's an audience).
