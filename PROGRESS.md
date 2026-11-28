# Progress

## Done
- Course structure agreed: home with two doors (guided road / full library), 20 tracks, 155 topics, 5 career goals.
- Topic format agreed: 12 parts, including interview questions of several types and levels.
- Look agreed: blue + amber, Plus Jakarta Sans / Inter / JetBrains Mono, light and dark themes, no avatar.
- Site foundation built: Astro + MDX + Preact, home, road, library, topic pages, credits, 404.
- Real SQL in the browser (sql.js), explain-this-line code, query patterns, GROUP BY animation.
- Progress saved in the browser; goal filter on the road; library search.
- SQL topics written: SELECT, WHERE, ORDER BY & LIMIT, GROUP BY, HAVING, JOINs.
- Reusable step animation (`StepAnimation`) driven by data in `src/data/animations/`.
- Second dataset (`cities`) for joins; every quoted number checked in `tests/unit/sql-track-facts.test.ts`.
- Tests: unit (course data, highlighter, lesson facts) and Playwright (phone + desktop).

## Next
1. Finish the SQL track: NULLs, CASE WHEN, Dates & times, Subqueries, CTEs, Window functions, Creating tables, Indexes & speed.
   Then the Data basics track, so the road starts at the very beginning.
2. Python in the browser (Pyodide, loaded only when needed) for the Python and pandas tracks.
3. Choose the name and domain; set `SITE.name` and `site` in `astro.config.mjs`; deploy to Cloudflare Pages.
4. Self-host the fonts (faster on slow networks, no third-party requests).
5. Sitemap and per-topic social images.

## Decisions still open
- Name and domain.
- What to charge for later (not before there's an audience).
