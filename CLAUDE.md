# Project notes for Claude

Data & AI course website. Read `README.md` for structure and `PROGRESS.md` for what's next.

## Rules
- Lessons follow the 12-part format in `docs/TOPIC_TEMPLATE.md`. `src/content/topics/sql/group-by.mdx` is the reference.
- Audience is worldwide: plain US English, global examples, amounts in $.
- Every number quoted in a lesson must be checked by a unit test that runs the real query.
- No videos or links out to social channels inside lessons.
- Every interactive part works on a phone, with a keyboard, with reduced motion, in light and dark themes.
- Heavy code (SQL engine, later Python) loads only when the learner needs it.
- Open-licensed dependencies only; record them in `CREDITS.md` and `src/pages/credits.astro`.
- No secrets in git. No tracking scripts.
- Before committing: `npm test`, `npm run check`, `npm run test:e2e`. (`npm run setup:py` once, for the pandas tests.)
- pandas example outputs come from `npm run gen:outputs`, never typed by hand.
- Keep commits small and update `PROGRESS.md`.
