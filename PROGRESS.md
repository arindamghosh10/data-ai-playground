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
- SQL topics written: SELECT, WHERE, ORDER BY & LIMIT, GROUP BY, HAVING, JOINs.
- Reusable step animation (`StepAnimation`) driven by data in `src/data/animations/`.
- Second dataset (`cities`) for joins; every quoted number checked in `tests/unit/sql-track-facts.test.ts`.
- Tests: unit (course data, highlighter, lesson facts) and Playwright (phone + desktop).

## Next
1. Finish the SQL track: NULLs, CASE WHEN, Dates & times, Subqueries, CTEs, Window functions, Creating tables, Indexes & speed.
2. pandas & NumPy track (needs the pandas package from the Pyodide CDN; check it loads in a real browser).
3. Choose the name and domain; set `SITE.name` and `site` in `astro.config.mjs`; deploy to Cloudflare Pages.
4. Self-host the fonts (faster on slow networks, no third-party requests).
5. Sitemap and per-topic social images.

## Decisions still open
- Name and domain.
- What to charge for later (not before there's an audience).
