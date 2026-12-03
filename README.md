# Data & AI course website

A free website that teaches data and AI from zero to building AI systems. Every topic is explained
simply, with an animation, code you can run in the browser, common mistakes, real use cases,
practice questions and interview questions.

The site name is a placeholder (`src/config.ts`) until the domain is chosen.

## Run it

```bash
npm install
npm run dev        # http://localhost:4321
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server with hot reload |
| `npm run build` | Builds the static site into `dist/` |
| `npm run preview` | Serves `dist/` locally |
| `npm test` | Unit tests (course data, engines, and every lesson number checked with real SQL and real Python) |
| `npm run test:e2e` | Browser tests on a phone and a desktop (Playwright) |
| `npm run check` | Type check |
| `npm run setup:py` | One-time: creates `.venv-py` with the same pandas/NumPy/matplotlib/SciPy/scikit-learn versions as Pyodide (plus seaborn and Plotly) (needed by `npm test`) |
| `npm run gen:outputs` | Re-runs every pandas and chart example and saves its real output and chart images in `public/lesson-charts/` (after changing an example) |

## How it's built

- **Astro** static site, lessons written in **MDX**, small **Preact** islands for the interactive parts.
- **Real SQL in the browser** with sql.js (SQLite as WebAssembly, ~690 KB). It downloads only when a
  learner presses Run, so pages stay light on slow connections.
- **Real Python in the browser** with Pyodide (Python 3.14 as WebAssembly, about 6 MB compressed). It's served
  by the site from `/pyodide/` (copied from `node_modules` by `scripts/copy-pyodide.mjs` before `dev` and `build`),
  runs in a background worker, starts only when a learner presses Run, and stops programs after 10 seconds.
  pandas and NumPy download the first time a lesson imports them. The build tries to fetch them so the site
  serves them itself; if it can't, they load from the official Pyodide CDN. Downloads happen before the
  10-second limit starts, and a failed download shows a clear message.
- **Progress** is saved in the learner's browser (`localStorage`). No accounts yet.
- **No tracking scripts.**

## Where things live

| Path | What |
|---|---|
| `src/data/curriculum.ts` | Every track and topic (the full course map) and the career goals |
| `src/content/topics/<track>/<slug>.mdx` | One file per written topic. Adding a file publishes the topic. |
| `src/components/lesson/` | Building blocks for lessons (sections, quiz, mistakes, interview questions…) |
| `src/components/islands/` | Interactive parts: SQL editor, explain-this-line code, query patterns |
| `src/components/animations/` | One "Explain with animation" per topic |
| `src/data/datasets.ts` | Small made-up datasets used in lessons |
| `docs/TOPIC_TEMPLATE.md` | How to write a new topic |
| `demo/` | The early layout demos (not part of the site) |

## Deploy (Cloudflare Pages)

After the first deploy, on a phone, press Run on /topics/pandas/dataframes/ (pandas output should appear),
/topics/charts/matplotlib/ and /topics/charts/seaborn/ (a chart should appear under the code), and
/topics/stats/distributions/. SciPy loads the same way when a learner runs a SciPy example; scikit-learn on /topics/ml/what-is-ml/ (it's the biggest download), and its bundled digits dataset on /topics/dl/cnns/. This couldn't be tested in the development sandbox.


Connect the repository in Cloudflare Pages with:

- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `NODE_VERSION=22`

Then set `site` in `astro.config.mjs` to the real domain.
