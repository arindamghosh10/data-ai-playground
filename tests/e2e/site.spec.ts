import { expect, test, type Page } from "@playwright/test";

/** Scroll a section into view and wait until its interactive island has loaded. */
async function ready(page: Page, section: string) {
  await page.locator(section).scrollIntoViewIfNeeded();
  await page.locator(`${section} astro-island:not([ssr])`).first().waitFor();
}

/** Wait until the Python editor itself (not just any island in the section) is interactive. */
async function pyReady(page: Page) {
  await page.locator("#code").scrollIntoViewIfNeeded();
  await page.locator('#code astro-island[component-url*="PythonPlayground"]:not([ssr])').waitFor();
}

/** On a phone, every animation table should fit without sideways scrolling. Steps through to the end. */
async function animTablesFit(page: Page, island: import("@playwright/test").Locator, isPhone: boolean) {
  if (!isPhone) return;
  const check = async () => {
    const wide = await island.locator(".sa-scroll").evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
    expect(wide, "an animation table is wider than a phone screen").toBe(0);
  };
  await check();
}

async function noSideScroll(page: Page) {
  const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(w).toBeLessThanOrEqual(0);
}

test("home → road → topic, with progress saved", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("data and AI");
  await noSideScroll(page);
  await page.getByRole("link", { name: /Start from zero/ }).click();
  await expect(page).toHaveURL(/\/road\/$/);
  await page.getByRole("button", { name: "Data Analyst" }).click();
  await expect(page.locator('.stage[data-track="ml"]')).toHaveClass(/off/);
  await page.locator("#continue").click();
  await expect(page).toHaveURL(/\/topics\/basics\/what-is-data\/$/);
  await noSideScroll(page);
  await page.getByRole("button", { name: "Mark as complete" }).click();
  await expect(page.locator("#donePill")).toBeVisible();
  await page.goto("/topics/");
  await expect(page.locator('a.topic[data-id="basics/what-is-data"]')).toHaveClass(/done/);
  await page.goto("/road/");
  await expect(page.locator("#continue")).toContainText("Rows, columns");
  expect(errors).toEqual([]);
});

test("library search filters topics", async ({ page }) => {
  await page.goto("/topics/");
  await page.getByPlaceholder(/Search/).fill("spark");
  await expect(page.locator("#track-spark")).toBeVisible();
  await expect(page.locator("#track-sql")).toBeHidden();
  await page.getByPlaceholder(/Search/).fill("zzzz");
  await expect(page.locator("#empty")).toBeVisible();
});

test.describe("GROUP BY topic", () => {
  test.beforeEach(async ({ page }) => page.goto("/topics/sql/group-by/"));

  test("animation steps through to the grouped totals", async ({ page }) => {
    await ready(page, "#idea");
    await page.getByRole("button", { name: /Explain with animation/ }).click();
    const next = page.getByRole("button", { name: "Next →" });
    for (let i = 0; i < 3; i++) await next.click();
    await expect(page.locator(".anim-sum").first()).toContainText("London");
    await expect(page.locator(".anim-sum").first()).toContainText("$290");
    await page.locator(".anim").getByRole("button", { name: "COUNT", exact: true }).click();
    await expect(page.locator(".anim-sum").first()).toContainText("3");
  });

  test("explain-this-line shows an explanation", async ({ page }) => {
    await ready(page, "#code");
    await page.getByRole("button", { name: "Explain line 4" }).click();
    await expect(page.locator(".cx-explain")).toContainText("GROUP BY city puts rows");
  });

  test("SQL playground runs real SQL and explains errors", async ({ page }) => {
    await page.locator("#code .pg-editor").scrollIntoViewIfNeeded();
    await page.locator("#code astro-island:not([ssr]) .pg-editor").waitFor();
    const editor = page.getByLabel("SQL editor for GROUP BY");
    await page.getByRole("button", { name: "▶ Run" }).click();
    await expect(page.locator(".pg .isl-result").first()).toContainText("London");
    await expect(page.locator(".pg .isl-result").first()).toContainText("290");
    await editor.fill("SELECT product, AVG(amount) FROM orders GROUP BY product;");
    await page.getByRole("button", { name: "▶ Run" }).click();
    await expect(page.locator(".pg .isl-result").first()).toContainText("92");
    await editor.fill("SELECT city FROM order GROUP BY city;");
    await page.getByRole("button", { name: "▶ Run" }).click();
    await expect(page.locator(".isl-error")).toBeVisible();
  });

  test("patterns run and show results", async ({ page }) => {
    await ready(page, "#patterns");
    await page.getByRole("tab", { name: "Filter groups" }).click();
    const patterns = page.locator("#patterns");
    await expect(patterns.locator(".isl-result")).toContainText("New York");
    await expect(patterns.locator(".isl-result")).not.toContainText("Tokyo");
  });

  test("quiz gives feedback", async ({ page }) => {
    await page.locator(".quiz").first().getByRole("button", { name: "COUNT(*)" }).click();
    await expect(page.locator(".quiz .fb").first()).toContainText("Correct");
  });

  test("interview filter and answers", async ({ page }) => {
    await page.getByRole("button", { name: "Hard", exact: true }).click();
    await expect(page.locator('.iv[data-level="Hard"]').first()).toBeVisible();
    await expect(page.locator('.iv[data-level="Easy"]').first()).toBeHidden();
    await page.locator('.iv[data-level="Hard"] summary').first().click();
    await expect(page.locator('.iv[data-level="Hard"]').first()).toContainText("What they're checking");
  });

  test("other-tools tabs switch", async ({ page }) => {
    await page.getByRole("tab", { name: "pandas" }).click();
    await expect(page.locator("#tools [role=tabpanel]:not([hidden])")).toContainText("groupby");
  });
});

test("indexes: the timing experiment shows SCAN without and SEARCH with an index", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/topics/sql/indexes-and-speed/");
  await page.locator('astro-island[component-url*="IndexLab"]').scrollIntoViewIfNeeded();
  await page.locator('astro-island[component-url*="IndexLab"]:not([ssr])').waitFor();
  await page.getByRole("button", { name: "▶ Run the experiment" }).click();
  await expect(page.locator(".ix-card").first()).toContainText("SCAN events", { timeout: 30_000 });
  await expect(page.locator(".ix-card.good")).toContainText("USING INDEX");
  await expect(page.locator(".sl-goal.done")).toContainText("faster");
});

test("theme toggle switches to dark", async ({ page }) => {
  await page.goto("/");
  await page.locator("#themeBtn").click();
  await page.locator("#themeBtn").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

for (const slug of ["select", "where", "order-by", "group-by", "having", "joins", "nulls", "case-when", "dates-and-times", "subqueries", "ctes", "window-functions", "creating-tables", "indexes-and-speed"]) {
  test(`SQL topic "${slug}" works end to end`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/topics/sql/${slug}/`);
    await noSideScroll(page);

    // Animation runs to its last step.
    await ready(page, "#idea");
    await page.locator("#idea").getByRole("button", { name: /Explain with animation/ }).click();
    const next = page.locator("#idea").getByRole("button", { name: "Next →" });
    const isPhone = test.info().project.name === "phone";
    while (await next.isVisible()) { await animTablesFit(page, page.locator("#idea"), isPhone); await next.click(); }
    await animTablesFit(page, page.locator("#idea"), isPhone);
    await expect(page.locator("#idea").getByRole("button", { name: "↺ Replay" })).toBeVisible();

    // The editor's starting query runs without an error.
    await page.locator("#code .pg-editor").scrollIntoViewIfNeeded();
    await page.locator("#code astro-island:not([ssr]) .pg-editor").waitFor();
    await page.locator("#code").getByRole("button", { name: "▶ Run", exact: true }).click();
    await expect(page.locator("#code .isl-result")).toBeVisible();
    await expect(page.locator("#code .isl-error")).toHaveCount(0);

    // Every pattern runs without an error.
    await ready(page, "#patterns");
    for (const tab of await page.locator("#patterns [role=tab]").all()) {
      await tab.click();
      if ((await tab.textContent()) === "Rules protect data") {
        // This pattern fails on purpose: the NOT NULL rule refuses the row.
        await expect(page.locator("#patterns .isl-error")).toContainText("can't be empty");
        continue;
      }
      await expect(page.locator("#patterns .isl-result")).toBeVisible({ timeout: 15_000 });
      await expect(page.locator("#patterns .isl-error")).toHaveCount(0);
    }
    await noSideScroll(page);
    expect(errors).toEqual([]);
  });
}

for (const slug of ["what-is-data", "rows-columns-and-tables", "types-of-data", "asking-good-questions", "averages-and-the-median", "spread-and-outliers", "probability-by-playing"]) {
  test(`basics topic "${slug}" loads and its animations run`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/topics/basics/${slug}/`);
    await noSideScroll(page);
    const islands = page.locator('astro-island[component-url*="StepAnimation"]');
    const n = await islands.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const island = islands.nth(i);
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute("ssr", "");
      await island.getByRole("button", { name: /Explain with animation|See what happens/ }).click();
      const panel = island.locator(".anim");
      const next = panel.getByRole("button", { name: "Next →" });
      const isPhone = test.info().project.name === "phone";
      while (await next.isVisible()) { await animTablesFit(page, island, isPhone); await next.click(); }
      await animTablesFit(page, island, isPhone);
      await expect(panel.getByRole("button", { name: "↺ Replay" })).toBeVisible();
    }
    await noSideScroll(page);
    expect(errors).toEqual([]);
  });
}

test("averages: dragging with the keyboard changes the mean; the founder moves it a lot", async ({ page }) => {
  await page.goto("/topics/basics/averages-and-the-median/");
  await ready(page, "#code");
  const plot = page.locator("#code .dp");
  await expect(plot.locator(".dp-stats")).toContainText("Mean 50");
  await expect(plot.locator(".dp-stats")).toContainText("Median 45");
  const sat = plot.getByRole("slider", { name: "Sat" });
  await sat.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+ArrowLeft");
  await expect(plot.locator(".dp-stats")).toContainText("Mean 45.7");
  await ready(page, "#patterns");
  await page.getByRole("button", { name: "Add the founder's salary" }).click();
  await expect(page.locator("#patterns .dp-stats")).toContainText("Mean 125k");
  await expect(page.locator("#patterns .dp-stats")).toContainText("Median 52.5k");
});

test("probability: 1000 rolls fill the chart", async ({ page }) => {
  await page.goto("/topics/basics/probability-by-playing/");
  await ready(page, "#code");
  await page.getByRole("button", { name: "Flip 1000×" }).click();
  await expect(page.locator(".dl-summary")).toContainText("1,000");
  await page.getByRole("tab", { name: "Roll two dice (total)" }).click();
  await page.getByRole("button", { name: "Roll 1000×" }).click();
  await expect(page.locator(".dl-summary")).toContainText("1,000");
});

test("types: sorting game gives feedback and a score", async ({ page }) => {
  await page.goto("/topics/basics/types-of-data/");
  await ready(page, "#code");
  const items = page.locator("#code .cl-item");
  await items.nth(5).getByRole("button", { name: "Number" }).click();
  await expect(items.nth(5)).toHaveClass(/no/);
  await expect(items.nth(5)).toContainText("It's Category");
  await items.nth(5).getByRole("button", { name: "Category" }).click();
  await expect(items.nth(5)).toHaveClass(/ok/);
});

for (const slug of ["formulas", "sorting-and-filtering", "pivot-tables", "lookups", "charts-in-sheets"]) {
  test(`spreadsheet topic "${slug}" loads and its animation runs`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/topics/sheets/${slug}/`);
    await noSideScroll(page);
    const island = page.locator('astro-island[component-url*="StepAnimation"]').first();
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute("ssr", "");
    await island.getByRole("button", { name: /Explain with animation/ }).click();
    const next = island.getByRole("button", { name: "Next →" });
    const isPhone = test.info().project.name === "phone";
    while (await next.isVisible()) { await animTablesFit(page, island, isPhone); await next.click(); }
    await animTablesFit(page, island, isPhone);
    await expect(island.getByRole("button", { name: "↺ Replay" })).toBeVisible();
    await ready(page, "#code");
    await noSideScroll(page);
    expect(errors).toEqual([]);
  });
}

test("formulas: typing a formula evaluates it and solves the challenge", async ({ page }) => {
  await page.goto("/topics/sheets/formulas/");
  await ready(page, "#code");
  const input = page.getByLabel("Formula for Maya's spreadsheet");
  await expect(page.locator(".sl-value")).toHaveText("670");
  await input.fill('=SUMIF(B2:B9,"London",D2:D9)');
  await expect(page.locator(".sl-value")).toHaveText("290");
  await expect(page.locator(".sl-goal")).toContainText("Challenge solved");
  await expect(page.locator(".sl-grid td.sl-ref")).toHaveCount(16);
  await input.fill("=SUMM(D2:D9)");
  await expect(page.locator(".sl-value")).toHaveText("#NAME?");
  await expect(page.locator(".sl-why")).toContainText("no function called SUMM");
});

test("lookups: XLOOKUP finds countries and explains #N/A", async ({ page }) => {
  await page.goto("/topics/sheets/lookups/");
  await ready(page, "#code");
  await expect(page.locator(".sl-value")).toHaveText("UK");
  await page.getByRole("button", { name: '=XLOOKUP("Rome",F2:F5,G2:G5)', exact: true }).click();
  await expect(page.locator(".sl-value")).toHaveText("#N/A");
  await page.getByLabel("Lookup formula").fill("=XLOOKUP(B4,F2:F5,G2:G5)");
  await expect(page.locator(".sl-goal")).toContainText("Challenge solved");
});

test("sorting & filtering: filters and sorting work", async ({ page }) => {
  await page.goto("/topics/sheets/sorting-and-filtering/");
  await ready(page, "#code");
  await page.getByLabel("City").selectOption("London");
  await expect(page.locator(".te-status")).toContainText("Showing 3 of 8");
  await page.getByRole("button", { name: /amount/ }).click();
  await page.getByRole("button", { name: /amount/ }).click();
  await expect(page.locator("#code tbody tr").first()).toContainText("160");
  await page.getByRole("button", { name: "Clear all" }).click();
  await page.getByLabel("Product").selectOption("Tea");
  await page.getByLabel("Amount at least").fill("80");
  await expect(page.locator(".te-status")).toContainText("Showing 2 of 8");
});

test("pivot tables: choosing columns builds the cross table", async ({ page }) => {
  await page.goto("/topics/sheets/pivot-tables/");
  await ready(page, "#code");
  await page.getByLabel("Columns").selectOption("product");
  const london = page.locator("#code tbody tr", { hasText: "London" });
  await expect(london).toContainText("$210");
  await page.getByLabel("Values").selectOption("Count");
  await expect(page.locator("#code tbody tr", { hasText: "Grand total" })).toContainText("8");
});

test("charts: verdicts and the misleading axis", async ({ page }) => {
  await page.goto("/topics/sheets/charts-in-sheets/");
  await ready(page, "#code");
  await expect(page.locator(".cp-verdict").first()).toContainText("Best fit");
  await page.getByRole("button", { name: "Line chart" }).click();
  await expect(page.locator(".cp-verdict").first()).toContainText("Misleading");
  await page.getByRole("button", { name: "Bar chart" }).click();
  await page.getByLabel("Start the axis at 0").uncheck();
  await expect(page.locator(".cp-verdict.cp-bad")).toContainText("$270");
  await page.getByRole("button", { name: "Show as table" }).click();
  await expect(page.locator("#code .isl-result")).toContainText("$290");
});

test.describe("Python in the browser", () => {
  test.setTimeout(90_000);

  for (const slug of ["setup-and-notebooks", "variables-and-types", "strings", "lists-and-dictionaries", "if-else", "loops", "functions", "reading-csv-and-json", "handling-errors", "modules-and-packages", "calling-apis", "classes"]) {
    test(`python topic "${slug}" runs its starting code`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`/topics/python/${slug}/`);
      await noSideScroll(page);
      const island = page.locator('astro-island[component-url*="StepAnimation"]').first();
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute("ssr", "");
      await island.getByRole("button", { name: /Explain with animation/ }).click();
      const next = island.getByRole("button", { name: "Next →" });
      const isPhone = test.info().project.name === "phone";
      while (await next.isVisible()) { await animTablesFit(page, island, isPhone); await next.click(); }
      await animTablesFit(page, island, isPhone);
      await pyReady(page);
      await page.locator("#code").getByRole("button", { name: "▶ Run" }).click();
      await expect(page.locator("#code .py-out pre")).not.toBeEmpty({ timeout: 60_000 });
      await expect(page.locator("#code .isl-error")).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test("files: Python reads the lesson CSV in the browser and solves the challenge", async ({ page }) => {
    await page.goto("/topics/python/reading-csv-and-json/");
    await pyReady(page);
    const run = page.locator("#code").getByRole("button", { name: "▶ Run" });
    await run.click();
    await expect(page.locator("#code .py-out pre")).toContainText("670", { timeout: 60_000 });
    await page.getByLabel("Python editor: CSV and JSON").fill('import csv\n\nwith open("/data/orders.csv") as f:\n    rows = list(csv.DictReader(f))\nprint(sum(int(r["amount"]) for r in rows if r["city"] == "London"))');
    await run.click();
    await expect(page.locator("#code .sl-goal")).toContainText("Challenge solved");
  });

  test("first program: output, challenge, friendly errors and the time limit", async ({ page }) => {
    await page.goto("/topics/python/setup-and-notebooks/");
    await pyReady(page);
    const editor = page.getByLabel("Python editor: first program");
    const run = page.locator("#code").getByRole("button", { name: "▶ Run" });
    await run.click();
    await expect(page.locator("#code .py-out pre")).toHaveText("Hello, data!\n5\n83.75", { timeout: 60_000 });

    await editor.fill("print(120 + 80 + 60 + 90 + 160 + 40 + 70 + 50)");
    await run.click();
    await expect(page.locator("#code .sl-goal")).toContainText("Challenge solved");

    await editor.fill("total = 670\nprint(totl)");
    await run.click();
    await expect(page.locator("#code .isl-error")).toContainText("NameError on line 2");
    await expect(page.locator("#code .isl-error")).toContainText('doesn\'t know "totl"');

    await editor.fill("while True:\n    pass");
    await run.click();
    await expect(page.locator("#code .isl-error")).toContainText("Stopped after 10 seconds", { timeout: 30_000 });

    // Python restarts cleanly after being stopped.
    await editor.fill('print("back")');
    await run.click();
    await expect(page.locator("#code .py-out pre")).toHaveText("back", { timeout: 60_000 });
  });
});

test.describe("pandas & NumPy topics", () => {
  test.setTimeout(120_000);
  for (const slug of ["numpy-arrays", "dataframes", "selecting-and-filtering", "cleaning-messy-data", "missing-values", "groupby", "merging-tables", "reshaping", "dates-and-time-series"]) {
    test(`pandas topic "${slug}" loads, animates and runs (or explains a failed download)`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`/topics/pandas/${slug}/`);
      await noSideScroll(page);
      const island = page.locator('astro-island[component-url*="StepAnimation"]').first();
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute("ssr", "");
      await island.getByRole("button", { name: /Explain with animation/ }).click();
      const next = island.getByRole("button", { name: "Next →" });
      const isPhone = test.info().project.name === "phone";
      while (await next.isVisible()) { await animTablesFit(page, island, isPhone); await next.click(); }
      await animTablesFit(page, island, isPhone);
      await pyReady(page);
      await page.locator("#code").getByRole("button", { name: "▶ Run", exact: true }).click();
      // Where the pandas/NumPy download works (the live site), output appears. Where it's blocked
      // (like this sandbox), the learner gets a clear message instead of a broken page.
      const outcome = page.locator("#code .py-out pre, #code .isl-error:has-text(\"Couldn't download\")");
      await expect(outcome.first()).toBeVisible({ timeout: 90_000 });
      // Pyodide's own download messages must never leak into the learner's output.
      await expect(page.locator("#code .py-out", { hasText: "Failed to load" })).toHaveCount(0);
      await expect(page.locator("#code .py-out", { hasText: "ModuleNotFoundError" })).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
});

test.describe("Charts & storytelling topics", () => {
  test.setTimeout(120_000);
  for (const slug of ["choosing-a-chart", "matplotlib", "seaborn", "plotly", "honest-vs-misleading-charts", "dashboards", "telling-a-story-with-data"]) {
    test(`charts topic "${slug}" loads, animates and shows example charts`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`/topics/charts/${slug}/`);
      await noSideScroll(page);
      const island = page.locator('astro-island[component-url*="StepAnimation"]').first();
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute("ssr", "");
      await island.getByRole("button", { name: /Explain with animation/ }).click();
      const next = island.getByRole("button", { name: "Next →" });
      const isPhone = test.info().project.name === "phone";
      while (await next.isVisible()) { await animTablesFit(page, island, isPhone); await next.click(); }
      await animTablesFit(page, island, isPhone);
      // Example chart images (generated by real matplotlib) load.
      for (const src of await page.locator("#patterns img").evaluateAll((els) => els.map((e) => e.getAttribute("src")!))) {
        const res = await page.request.get(src);
        expect(res.status(), src).toBe(200);
        expect(res.headers()["content-type"]).toContain("image/png");
      }
      await noSideScroll(page);
      expect(errors).toEqual([]);
    });
  }

  test("matplotlib: Run draws a chart, or explains a failed download", async ({ page }) => {
    await page.goto("/topics/charts/matplotlib/");
    await pyReady(page);
    await page.locator("#code").getByRole("button", { name: "▶ Run", exact: true }).click();
    const outcome = page.locator("#code .py-fig img, #code .isl-error:has-text(\"Couldn't download matplotlib\")");
    await expect(outcome.first()).toBeVisible({ timeout: 90_000 });
    await expect(page.locator("#code .py-out", { hasText: "Failed to load" })).toHaveCount(0);
  });

  test("widgets: interactive chart, misleading lab, dashboard, story", async ({ page }) => {
    await page.goto("/topics/charts/plotly/");
    const chart = page.locator('astro-island[component-url*="ChartWidgets"]').first();
    await chart.scrollIntoViewIfNeeded();
    await expect(chart).not.toHaveAttribute("ssr", "");
    await chart.getByRole("button", { name: "Tokyo" }).click();
    await expect(chart.getByRole("button", { name: "Tokyo" })).toHaveAttribute("aria-pressed", "false");
    await chart.locator("g.cp-hit").nth(5).focus();
    await expect(chart.locator(".cp-tip")).toContainText("Sat");
    await expect(chart.locator(".cp-tip")).toContainText("London 70");

    await page.goto("/topics/charts/honest-vs-misleading-charts/");
    const lab = page.locator('astro-island[component-url*="ChartWidgets"]').first();
    await lab.scrollIntoViewIfNeeded();
    await expect(lab).not.toHaveAttribute("ssr", "");
    await expect(lab.locator(".cp-verdict")).toContainText("Honest");
    await lab.getByLabel("Show every week").uncheck();
    await expect(lab.locator(".ms-title")).toContainText("crashed 59%");
    await expect(lab.locator(".cp-verdict")).toContainText("Misleading");

    await page.goto("/topics/charts/dashboards/");
    const db = page.locator('astro-island[component-url*="ChartWidgets"]').first();
    await db.scrollIntoViewIfNeeded();
    await expect(db).not.toHaveAttribute("ssr", "");
    await expect(db.locator(".db-tile").first()).toContainText("$1,005");
    await expect(db.locator(".db-tile").nth(2)).toContainText("$91.36");
    await db.getByRole("combobox", { name: "City" }).selectOption("Tokyo");
    await db.getByRole("combobox", { name: "Product" }).selectOption("Tea");
    await expect(db.locator(".db-tile").first()).toContainText("$40");

    await page.goto("/topics/charts/telling-a-story-with-data/");
    const story = page.locator('astro-island[component-url*="ChartWidgets"]').first();
    await story.scrollIntoViewIfNeeded();
    await expect(story).not.toHaveAttribute("ssr", "");
    await story.getByRole("button", { name: "After: a story" }).click();
    await expect(story.locator(".ms-title")).toContainText("Tokyo sells less than half of London");
  });
});

test.describe("Statistics topics", () => {
  test.setTimeout(120_000);
  for (const slug of ["distributions", "the-normal-curve", "sampling", "confidence-intervals", "correlation-vs-causation", "hypothesis-tests", "a-b-tests"]) {
    test(`stats topic "${slug}" loads, animates and runs (or explains a failed download)`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`/topics/stats/${slug}/`);
      await noSideScroll(page);
      const island = page.locator('astro-island[component-url*="StepAnimation"]').first();
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute("ssr", "");
      await island.getByRole("button", { name: /Explain with animation/ }).click();
      const next = island.getByRole("button", { name: "Next →" });
      const isPhone = test.info().project.name === "phone";
      while (await next.isVisible()) { await animTablesFit(page, island, isPhone); await next.click(); }
      await animTablesFit(page, island, isPhone);
      for (const src of await page.locator("#patterns img").evaluateAll((els) => els.map((e) => e.getAttribute("src")!))) {
        const res = await page.request.get(src);
        expect(res.status(), src).toBe(200);
      }
      // The widget hydrates without errors and fits the screen.
      const widget = page.locator('astro-island[component-url*="StatsWidgets"]').first();
      await widget.scrollIntoViewIfNeeded();
      await expect(widget).not.toHaveAttribute("ssr", "");
      await noSideScroll(page);
      await pyReady(page);
      await page.locator("#code").getByRole("button", { name: "▶ Run", exact: true }).click();
      if (slug === "a-b-tests") {
        // Plain Python: runs everywhere, so check the real output.
        await expect(page.locator("#code .py-out pre")).toContainText("B wins", { timeout: 60_000 });
      } else {
        const outcome = page.locator("#code .py-out pre, #code .isl-error:has-text(\"Couldn't download\")");
        await expect(outcome.first()).toBeVisible({ timeout: 90_000 });
        await expect(page.locator("#code .py-out", { hasText: "Failed to load" })).toHaveCount(0);
      }
      expect(errors).toEqual([]);
    });
  }

  test("widgets respond to input", async ({ page }) => {
    await page.goto("/topics/stats/distributions/");
    let w = page.locator('astro-island[component-url*="StatsWidgets"]').first();
    await w.scrollIntoViewIfNeeded();
    await expect(w).not.toHaveAttribute("ssr", "");
    await expect(w.locator(".db-tile").first()).toContainText("$9.06");
    await w.getByLabel("Add one $500 order").check();
    await expect(w.locator(".db-tile").first()).toContainText("$9.87");
    await w.getByRole("button", { name: "Wait time" }).click();
    await expect(w.locator(".db-tile").nth(1)).toContainText("4.10 min");

    await page.goto("/topics/stats/the-normal-curve/");
    w = page.locator('astro-island[component-url*="StatsWidgets"]').first();
    await w.scrollIntoViewIfNeeded();
    await expect(w).not.toHaveAttribute("ssr", "");
    await expect(w.locator(".db-tile").nth(1)).toContainText("94.9%");
    const slider = w.getByRole("slider");
    await slider.focus();
    for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
    await expect(w.locator(".st-slider")).toContainText("7.0 minutes");
    await expect(w.locator(".db-tile").first()).toContainText("2.52");

    await page.goto("/topics/stats/sampling/");
    w = page.locator('astro-island[component-url*="StatsWidgets"]').first();
    await w.scrollIntoViewIfNeeded();
    await expect(w).not.toHaveAttribute("ssr", "");
    await w.getByRole("button", { name: "Draw 100 samples" }).click();
    await expect(w.locator(".db-tile").nth(1)).toContainText("100");

    await page.goto("/topics/stats/confidence-intervals/");
    w = page.locator('astro-island[component-url*="StatsWidgets"]').first();
    await w.scrollIntoViewIfNeeded();
    await expect(w).not.toHaveAttribute("ssr", "");
    await w.getByRole("button", { name: "Draw 20 new samples" }).click();
    await expect(w.locator(".cp-verdict")).toContainText("of 40");

    await page.goto("/topics/stats/correlation-vs-causation/");
    w = page.locator('astro-island[component-url*="StatsWidgets"]').first();
    await w.scrollIntoViewIfNeeded();
    await expect(w).not.toHaveAttribute("ssr", "");
    await w.getByRole("combobox").selectOption("iced-park");
    await expect(w.locator(".ms-title")).toContainText("r = 0.77");
    await expect(w.locator(".cp-verdict")).toContainText("Not causal");

    await page.goto("/topics/stats/hypothesis-tests/");
    w = page.locator('astro-island[component-url*="StatsWidgets"]').first();
    await w.scrollIntoViewIfNeeded();
    await expect(w).not.toHaveAttribute("ssr", "");
    await w.getByRole("button", { name: "Shuffle 1,000 times" }).click();
    await expect(w.locator(".db-tile").nth(1)).toContainText("1,000");

    await page.goto("/topics/stats/a-b-tests/");
    w = page.locator('astro-island[component-url*="StatsWidgets"]').first();
    await w.scrollIntoViewIfNeeded();
    await expect(w).not.toHaveAttribute("ssr", "");
    await expect(w.locator(".cp-verdict")).toContainText("B wins");
    await w.getByRole("group", { name: /B:/ }).getByLabel("Orders").fill("110");
    await expect(w.locator(".cp-verdict")).toContainText("No clear winner yet");
  });
});

test.describe("Math for ML topics", () => {
  test.setTimeout(120_000);
  for (const slug of ["vectors", "matrices", "slopes-and-derivatives", "gradients", "probability-for-ml"]) {
    test(`math topic "${slug}" loads, animates and runs (or explains a failed download)`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`/topics/math/${slug}/`);
      await noSideScroll(page);
      const island = page.locator('astro-island[component-url*="StepAnimation"]').first();
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute("ssr", "");
      await island.getByRole("button", { name: /Explain with animation/ }).click();
      const next = island.getByRole("button", { name: "Next →" });
      const isPhone = test.info().project.name === "phone";
      while (await next.isVisible()) { await animTablesFit(page, island, isPhone); await next.click(); }
      await animTablesFit(page, island, isPhone);
      for (const src of await page.locator("#patterns img").evaluateAll((els) => els.map((e) => e.getAttribute("src")!))) {
        expect((await page.request.get(src)).status(), src).toBe(200);
      }
      const widget = page.locator('astro-island[component-url*="MathWidgets"]').first();
      await widget.scrollIntoViewIfNeeded();
      await expect(widget).not.toHaveAttribute("ssr", "");
      await noSideScroll(page);
      await pyReady(page);
      await page.locator("#code").getByRole("button", { name: "▶ Run", exact: true }).click();
      if (slug === "slopes-and-derivatives" || slug === "probability-for-ml") {
        // Plain Python: runs everywhere, so check the real output.
        await expect(page.locator("#code .py-out pre")).toContainText(slug === "probability-for-ml" ? "16.1%" : "exact derivative at $3: 80", { timeout: 60_000 });
      } else {
        const outcome = page.locator("#code .py-out pre, #code .isl-error:has-text(\"Couldn't download\")");
        await expect(outcome.first()).toBeVisible({ timeout: 90_000 });
        await expect(page.locator("#code .py-out", { hasText: "Failed to load" })).toHaveCount(0);
      }
      expect(errors).toEqual([]);
    });
  }

  test("widgets respond to input", async ({ page }) => {
    const open = async (slug: string) => {
      await page.goto(`/topics/math/${slug}/`);
      const w = page.locator('astro-island[component-url*="MathWidgets"]').first();
      await w.scrollIntoViewIfNeeded();
      await expect(w).not.toHaveAttribute("ssr", "");
      return w;
    };
    let w = await open("vectors");
    await expect(w.locator(".mw-top")).toContainText("Flat white");
    const sweet = w.getByRole("slider", { name: /Sweetness/ });
    await sweet.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
    await expect(w.locator(".mw-top")).not.toContainText("Flat white");

    w = await open("matrices");
    await w.getByRole("button", { name: "Chen (Tokyo)" }).click();
    await expect(w.locator(".cp-verdict")).toContainText("22.6");

    w = await open("slopes-and-derivatives");
    await expect(w.locator(".db-tile").nth(1)).toContainText("80");
    const price = w.getByRole("slider");
    await price.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
    await expect(w.locator(".db-tile").nth(2)).toContainText("Best");

    w = await open("gradients");
    await w.getByRole("button", { name: "10 steps" }).click();
    await w.getByRole("button", { name: "10 steps" }).click();
    await expect(w.locator(".db-tile").nth(1)).toContainText("2.944");

    w = await open("probability-for-ml");
    await expect(w.locator(".cp-verdict")).toContainText("16.1%");
  });
});

test.describe("Machine learning topics", () => {
  test.setTimeout(120_000);
  const slugs = ["what-is-ml", "linear-regression", "logistic-regression", "decision-trees", "random-forests-and-boosting", "clustering", "overfitting", "train-test-split", "cross-validation", "evaluation-metrics", "feature-engineering", "scikit-learn-pipelines"];
  for (const slug of slugs) {
    test(`ML topic "${slug}" loads, animates and runs (or explains a failed download)`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`/topics/ml/${slug}/`);
      await noSideScroll(page);
      const island = page.locator('astro-island[component-url*="StepAnimation"]').first();
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute("ssr", "");
      await island.getByRole("button", { name: /Explain with animation/ }).click();
      const next = island.getByRole("button", { name: "Next →" });
      const isPhone = test.info().project.name === "phone";
      while (await next.isVisible()) { await animTablesFit(page, island, isPhone); await next.click(); }
      await animTablesFit(page, island, isPhone);
      for (const src of await page.locator("#patterns img").evaluateAll((els) => els.map((e) => e.getAttribute("src")!))) {
        expect((await page.request.get(src)).status(), src).toBe(200);
      }
      const widget = page.locator('astro-island[component-url*="MLWidgets"]').first();
      await widget.scrollIntoViewIfNeeded();
      await expect(widget).not.toHaveAttribute("ssr", "");
      await noSideScroll(page);
      await pyReady(page);
      await page.locator("#code").getByRole("button", { name: "▶ Run", exact: true }).click();
      // scikit-learn comes from the package CDN, which the test sandbox can't reach: either real output or the friendly message.
      const outcome = page.locator("#code .py-out pre, #code .isl-error:has-text(\"Couldn't download\")");
      await expect(outcome.first()).toBeVisible({ timeout: 90_000 });
      await expect(page.locator("#code .py-out", { hasText: "Failed to load" })).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test("widgets respond to input", async ({ page }) => {
    const open = async (slug: string) => {
      await page.goto(`/topics/ml/${slug}/`);
      const w = page.locator('astro-island[component-url*="MLWidgets"]').first();
      await w.scrollIntoViewIfNeeded();
      await expect(w).not.toHaveAttribute("ssr", "");
      return w;
    };
    let w = await open("what-is-ml");
    await w.getByRole("group", { name: "Task 4: choose a type" }).getByRole("button", { name: "No ML needed" }).click();
    await expect(w.locator(".cp-best")).toContainText("one-line formula");
    await w.getByRole("group", { name: "Task 1: choose a type" }).getByRole("button", { name: "ML: find groups" }).click();
    await expect(w.locator(".cp-bad")).toHaveCount(1);

    w = await open("linear-regression");
    await w.getByRole("button", { name: "Show the least-squares line" }).click();
    await expect(w.locator(".cp-verdict")).toContainText("Spot on");

    w = await open("logistic-regression");
    await expect(w.locator(".db-tile").nth(2)).toContainText("Churns");
    const days = w.getByRole("slider", { name: /Days since last visit/ });
    await days.focus();
    for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowLeft");
    await expect(w.locator(".db-tile").nth(2)).toContainText("Stays");

    w = await open("decision-trees");
    await w.getByRole("button", { name: "depth 2" }).click();
    await expect(w.locator(".ml-tree .ml-leaf")).toHaveCount(4);

    w = await open("random-forests-and-boosting");
    const trees = w.getByRole("slider");
    await trees.focus();
    await page.keyboard.press("End");
    await expect(w.locator(".ml-vote")).toHaveCount(50);

    w = await open("clustering");
    await w.getByRole("button", { name: "Run to the end" }).click();
    await expect(w.locator(".isl-status")).toContainText("Done");

    w = await open("overfitting");
    const deg = w.getByRole("slider");
    await deg.focus();
    await page.keyboard.press("End");
    await expect(w.locator(".cp-verdict")).toContainText("Overfit");

    w = await open("train-test-split");
    await expect(w.locator(".db-tile").nth(1)).toContainText("1.000");

    w = await open("cross-validation");
    await w.getByRole("button", { name: "10 folds" }).click();
    await expect(w.locator(".ml-folds tbody tr")).toHaveCount(10);

    w = await open("evaluation-metrics");
    const thr = w.getByRole("slider");
    await thr.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
    await expect(w.locator(".isl-status")).toContainText("Low threshold");

    w = await open("feature-engineering");
    await w.getByRole("checkbox", { name: "weekday (0–6)" }).uncheck();
    await w.getByRole("checkbox", { name: "weekend (0/1)" }).check();
    await w.getByRole("checkbox", { name: "(temperature − 12)²" }).check();
    await expect(w.locator(".cp-verdict")).toContainText("Excellent");

    w = await open("scikit-learn-pipelines");
    await w.getByRole("button", { name: "Check the order" }).click();
    await expect(w.locator(".cp-bad")).toBeVisible();
  });
});

test.describe("Deep learning topics", () => {
  test.setTimeout(120_000);
  const slugs = ["the-neuron", "layers", "activation-functions", "gradient-descent", "backpropagation", "training-loop", "embeddings", "cnns", "transformers"];
  for (const slug of slugs) {
    test(`DL topic "${slug}" loads, animates and runs (or explains a failed download)`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`/topics/dl/${slug}/`);
      await noSideScroll(page);
      const island = page.locator('astro-island[component-url*="StepAnimation"]').first();
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute("ssr", "");
      await island.getByRole("button", { name: /Explain with animation/ }).click();
      const next = island.getByRole("button", { name: "Next →" });
      const isPhone = test.info().project.name === "phone";
      while (await next.isVisible()) { await animTablesFit(page, island, isPhone); await next.click(); }
      await animTablesFit(page, island, isPhone);
      for (const src of await page.locator("#patterns img").evaluateAll((els) => els.map((e) => e.getAttribute("src")!))) {
        expect((await page.request.get(src)).status(), src).toBe(200);
      }
      const widget = page.locator('astro-island[component-url*="DLWidgets"]').first();
      await widget.scrollIntoViewIfNeeded();
      await expect(widget).not.toHaveAttribute("ssr", "");
      await noSideScroll(page);
      await pyReady(page);
      await page.locator("#code").getByRole("button", { name: "▶ Run", exact: true }).first().click();
      // Packages come from the package CDN, which the test sandbox can't reach: either real output or the friendly message.
      const outcome = page.locator("#code .py-out pre, #code .isl-error:has-text(\"Couldn't download\")");
      await expect(outcome.first()).toBeVisible({ timeout: 90_000 });
      await expect(page.locator("#code .py-out", { hasText: "Failed to load" })).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test("training loop page shows the PyTorch loop read-only", async ({ page }) => {
    await page.goto("/topics/dl/training-loop/");
    await expect(page.locator("#code")).toContainText("loss.backward()");
    await expect(page.locator("#code")).toContainText(/PyTorch can.t run in browser Python/);
  });

  test("widgets respond to input", async ({ page }) => {
    const open = async (slug: string) => {
      await page.goto(`/topics/dl/${slug}/`);
      const w = page.locator('astro-island[component-url*="DLWidgets"]').first();
      await w.scrollIntoViewIfNeeded();
      await expect(w).not.toHaveAttribute("ssr", "");
      return w;
    };
    let w = await open("the-neuron");
    await w.getByRole("button", { name: "Use the trained weights" }).click();
    await expect(w.locator(".db-tile").first()).toContainText("91%");
    await expect(w.locator(".isl-status")).toContainText("weights training found");

    w = await open("layers");
    await w.getByRole("button", { name: "8 hidden" }).click();
    await expect(w.locator(".db-tile").nth(1)).toContainText("33");
    await expect(w.locator(".isl-status")).toContainText("close around the sweet spot", { timeout: 15_000 });

    w = await open("activation-functions");
    await w.getByRole("button", { name: "ReLU" }).click();
    const z = w.getByRole("slider", { name: /Input z/ });
    await z.focus();
    for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
    await expect(w.locator(".db-tile").nth(1)).toContainText("1");
    await expect(w.locator(".isl-status")).toContainText("survives many layers");

    w = await open("gradient-descent");
    await w.getByRole("button", { name: "Adam" }).click();
    await expect(w.locator(".isl-status")).toContainText("Adam adapts");

    w = await open("backpropagation");
    await w.getByRole("button", { name: "1. Forward pass" }).click();
    await expect(w.locator(".db-tile").nth(1)).toContainText("0.903");
    await w.getByRole("button", { name: "2. Backward pass" }).click();
    await expect(w.locator("table")).toContainText("−0.2825");
    await w.getByRole("button", { name: "3. Update weights" }).click();
    await w.getByRole("button", { name: "1. Forward pass" }).click();
    await expect(w.locator(".db-tile").nth(1)).toContainText("0.68");

    w = await open("training-loop");
    await w.getByRole("checkbox", { name: /Early stopping/ }).check();
    await expect(w.locator(".db-tile").first()).toContainText("stopped early");

    w = await open("embeddings");
    await w.getByRole("combobox").selectOption("matcha");
    await expect(w.locator(".dl-near")).toContainText("green tea");

    w = await open("cnns");
    await w.getByRole("button", { name: "Clear" }).click();
    await expect(w.getByRole("button", { name: "row 2, column 2", exact: true })).toHaveAttribute("aria-pressed", "false");
    await w.getByRole("button", { name: "row 2, column 2", exact: true }).click();
    await expect(w.getByRole("button", { name: "row 2, column 2", exact: true })).toHaveAttribute("aria-pressed", "true");
    await w.getByRole("button", { name: "Draw a 7" }).click();
    await w.getByRole("button", { name: "blur (average)" }).click();
    await expect(w.locator(".isl-status")).toContainText("Blur averages");

    w = await open("transformers");
    await w.getByRole("checkbox", { name: /Causal mask/ }).check();
    await w.getByRole("button", { name: "ordered", exact: true }).click();
    await expect(w.locator(".dl-bars")).toContainText("hidden");
  });
});

test.describe("LLM topics", () => {
  test.setTimeout(120_000);
  const slugs = ["tokens", "attention", "how-llms-are-trained", "prompting", "calling-an-llm-api", "structured-outputs", "embeddings-and-vector-search", "rag", "fine-tuning-vs-rag", "evaluating-llms", "cost-and-speed", "safety-and-guardrails"];
  for (const slug of slugs) {
    test(`LLM topic "${slug}" loads, animates and runs (or explains a failed download)`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`/topics/llm/${slug}/`);
      await noSideScroll(page);
      const island = page.locator('astro-island[component-url*="StepAnimation"]').first();
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute("ssr", "");
      await island.getByRole("button", { name: /Explain with animation/ }).click();
      const next = island.getByRole("button", { name: "Next →" });
      const isPhone = test.info().project.name === "phone";
      while (await next.isVisible()) { await animTablesFit(page, island, isPhone); await next.click(); }
      await animTablesFit(page, island, isPhone);
      for (const src of await page.locator("#patterns img").evaluateAll((els) => els.map((e) => e.getAttribute("src")!))) {
        expect((await page.request.get(src)).status(), src).toBe(200);
      }
      const widget = page.locator('astro-island[component-url*="LLMWidgets"]').first();
      await widget.scrollIntoViewIfNeeded();
      await expect(widget).not.toHaveAttribute("ssr", "");
      await noSideScroll(page);
      await pyReady(page);
      await page.locator("#code").getByRole("button", { name: "▶ Run", exact: true }).first().click();
      const outcome = page.locator("#code .py-out pre, #code .isl-error:has-text(\"Couldn't download\")");
      await expect(outcome.first()).toBeVisible({ timeout: 90_000 });
      await expect(page.locator("#code .py-out", { hasText: "Failed to load" })).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test("API lessons show real SDK calls read-only, with no key in the code", async ({ page }) => {
    await page.goto("/topics/llm/calling-an-llm-api/");
    await expect(page.locator("#code")).toContainText("client.messages.create(");
    await expect(page.locator("#code")).not.toContainText("sk-ant");
    await page.goto("/topics/llm/structured-outputs/");
    await expect(page.locator("#code")).toContainText("output_format=Review");
  });

  test("widgets respond to input", async ({ page }) => {
    const open = async (slug: string) => {
      await page.goto(`/topics/llm/${slug}/`);
      const w = page.locator('astro-island[component-url*="LLMWidgets"]').first();
      await w.scrollIntoViewIfNeeded();
      await expect(w).not.toHaveAttribute("ssr", "");
      return w;
    };
    let w = await open("tokens");
    await expect(w.locator(".db-tile").nth(2)).toContainText("12");
    await w.getByRole("textbox", { name: /Text to tokenize/ }).fill("blueberry");
    await expect(w.locator(".db-tile").nth(2)).toContainText("8");
    const merges = w.getByRole("slider", { name: /Merges learned/ });
    await merges.focus();
    await page.keyboard.press("Home");
    await expect(w.locator(".db-tile").nth(2)).toContainText("9");
    await expect(w.locator(".isl-status")).toContainText("every letter is its own token");

    w = await open("attention");
    await w.getByRole("button", { name: "latte", exact: true }).click();
    await expect(w.locator(".dl-bars")).toContainText("masked");
    const len = w.getByRole("slider", { name: /Prompt length/ });
    await len.focus();
    await page.keyboard.press("End");
    await expect(w.locator(".db-tile").nth(1)).toContainText("1 trillion");
    await w.getByRole("checkbox", { name: /KV cache/ }).uncheck();
    await expect(w.locator(".isl-status")).toContainText("explodes");

    w = await open("how-llms-are-trained");
    await w.getByRole("combobox", { name: /After the word/ }).selectOption("cold");
    await expect(w.locator(".dl-bars")).toContainText("brew");
    await expect(w.locator(".dl-bars")).toContainText("67%");
    const before = await w.locator(".llm-gen").textContent();
    await w.getByRole("button", { name: "Generate again" }).click();
    await expect(w.locator(".llm-gen")).not.toHaveText(before!);

    w = await open("prompting");
    for (const name of ["Role", "Context", "Output format", "An example"]) await w.getByRole("checkbox", { name }).check();
    await expect(w.locator(".isl-status")).toContainText("A complete prompt");
    await expect(w.locator(".db-tile").first()).toContainText("6 of 6");

    w = await open("calling-an-llm-api");
    const answer = w.getByRole("slider", { name: /Length of the answer/ });
    await answer.focus();
    await page.keyboard.press("End");
    await expect(w.locator(".db-tile").nth(1)).toContainText("stop_reason: max_tokens");
    await expect(w.locator(".isl-status")).toContainText("cut off");

    w = await open("structured-outputs");
    await expect(w.locator(".llm-verdict")).toContainText("not valid JSON");
    await w.getByRole("checkbox", { name: /Clean up first/ }).check();
    await expect(w.locator(".llm-verdict")).toContainText("ok");
    await w.getByRole("button", { name: "Answer 6" }).click();
    await expect(w.locator(".llm-verdict")).toContainText("rating should be int");
  });

  test("part 2 widgets respond to input", async ({ page }) => {
    const open = async (slug: string) => {
      await page.goto(`/topics/llm/${slug}/`);
      const w = page.locator('astro-island[component-url*="LLMWidgets2"]').first();
      await w.scrollIntoViewIfNeeded();
      await expect(w).not.toHaveAttribute("ssr", "");
      return w;
    };
    let w = await open("embeddings-and-vector-search");
    await expect(w.locator(".llm-hits li").first()).toContainText("A drink arrived cold or wrong");
    await expect(w.locator(".llm-hits li").first()).toContainText("0.62");
    await w.getByRole("button", { name: "I want my money back" }).click();
    await expect(w.locator(".isl-status")).toContainText("every score is 0");
    await w.getByRole("searchbox", { name: /Search the help center/ }).fill("can I bring my dog");
    await expect(w.locator(".llm-hits li").first()).toContainText("Dogs and pets");

    w = await open("rag");
    await expect(w.locator(".llm-pre")).toContainText('<doc id="cold-drink">');
    await w.getByRole("combobox", { name: /Question/ }).selectOption("Do you sell bicycles?");
    await expect(w.locator(".llm-verdict")).toContainText("I don't know");
    await expect(w.locator(".llm-pre")).toHaveCount(0);

    w = await open("fine-tuning-vs-rag");
    await expect(w.locator(".llm-verdict")).toContainText("prompting");
    const ex = w.getByRole("slider", { name: /Good examples/ });
    await ex.focus();
    await page.keyboard.press("End");
    await expect(w.locator(".llm-verdict")).toContainText("Start with: fine-tuning");
    await w.getByRole("checkbox", { name: /facts change often/ }).check();
    await expect(w.locator(".llm-verdict")).toContainText("Start with: RAG");

    w = await open("evaluating-llms");
    await expect(w.locator(".db-tile").nth(2)).toContainText("2");
    await w.getByRole("checkbox", { name: /Only questions where/ }).check();
    await expect(w.locator("tbody tr")).toHaveCount(5);
    await w.getByRole("button", { name: "LLM judge (4+)" }).click();
    await expect(w.locator(".isl-status")).toContainText("matcha");

    w = await open("cost-and-speed");
    await expect(w.locator(".db-tile").nth(1)).toContainText("$1,650");
    await w.getByRole("checkbox", { name: /Batch/ }).check();
    await expect(w.locator(".db-tile").nth(1)).toContainText("$825");
    await w.getByRole("button", { name: "Small model" }).click();
    await expect(w.locator(".isl-status")).toContainText("small model $1 in");

    w = await open("safety-and-guardrails");
    await expect(w.locator(".llm-gen")).toContainText("[EMAIL]");
    await w.getByRole("button", { name: "Ticket 3" }).click();
    await expect(w.locator(".db-tile").nth(1)).toContainText("flagged");
    await w.getByRole("textbox", { name: /customer's message/ }).fill("Card 4111 1111 1111 1111, call +1 212 555 0147");
    await expect(w.locator(".llm-gen")).toHaveText("Card [CARD], call [PHONE]");
  });
});

test.describe("AI agents topics", () => {
  test.setTimeout(120_000);
  const slugs = ["what-is-an-agent", "tool-use", "mcp", "memory", "planning", "multi-agent-systems", "evaluating-agents", "build-your-own-agent"];
  for (const slug of slugs) {
    test(`agents topic "${slug}" loads, animates and runs`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`/topics/agents/${slug}/`);
      await noSideScroll(page);
      const island = page.locator('astro-island[component-url*="StepAnimation"]').first();
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute("ssr", "");
      await island.getByRole("button", { name: /Explain with animation/ }).click();
      const next = island.getByRole("button", { name: "Next →" });
      const isPhone = test.info().project.name === "phone";
      while (await next.isVisible()) { await animTablesFit(page, island, isPhone); await next.click(); }
      await animTablesFit(page, island, isPhone);
      const widget = page.locator('astro-island[component-url*="AgentWidgets"]').first();
      await widget.scrollIntoViewIfNeeded();
      await expect(widget).not.toHaveAttribute("ssr", "");
      await noSideScroll(page);
      await pyReady(page);
      await page.locator("#code").getByRole("button", { name: "▶ Run", exact: true }).first().click();
      const outcome = page.locator("#code .py-out pre, #code .isl-error:has-text(\"Couldn't download\")");
      await expect(outcome.first()).toBeVisible({ timeout: 90_000 });
      await expect(page.locator("#code .py-out", { hasText: "Failed to load" })).toHaveCount(0);
      await expect(page.locator("#code .py-out", { hasText: "Traceback" })).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test("SDK examples are read-only, with no key in the code", async ({ page }) => {
    await page.goto("/topics/agents/tool-use/");
    await expect(page.locator("#code")).toContainText("client.messages.create(");
    await page.goto("/topics/agents/build-your-own-agent/");
    await expect(page.locator("#code")).toContainText("system=SYSTEM");
    await expect(page.locator("#code")).not.toContainText("sk-ant");
  });

  test("widgets respond to input", async ({ page }) => {
    const open = async (slug: string) => {
      await page.goto(`/topics/agents/${slug}/`);
      const w = page.locator('astro-island[component-url*="AgentWidgets"]').first();
      await w.scrollIntoViewIfNeeded();
      await expect(w).not.toHaveAttribute("ssr", "");
      return w;
    };
    let w = await open("what-is-an-agent");
    await w.getByRole("button", { name: "Next step →" }).click();
    await expect(w.locator(".ag-feed")).toContainText("get_order");
    await w.getByRole("button", { name: "Show all" }).click();
    await expect(w.locator(".ag-feed")).toContainText("I've refunded $9.50.");
    await expect(w.locator(".db-tile").first()).toContainText("3");

    w = await open("tool-use");
    await w.getByRole("button", { name: "check_stock" }).click();
    await w.getByRole("button", { name: "city not allowed" }).click();
    await expect(w.locator(".llm-verdict")).toContainText("is_error: true");
    await w.getByRole("textbox").fill("not json");
    await expect(w.locator("pre")).toContainText("must be a JSON object");

    w = await open("mcp");
    await w.getByRole("button", { name: "tools/list" }).click();
    await expect(w.getByLabel("Reply")).toContainText("inputSchema");
    await w.getByRole("button", { name: "unknown method" }).click();
    await expect(w.getByLabel("Reply")).toContainText("-32601");

    w = await open("memory");
    const budget = w.getByRole("slider", { name: /Token budget/ });
    await budget.focus();
    await page.keyboard.press("Home");
    await expect(w.locator(".ag-dropped")).toHaveCount(10);
    await w.getByRole("combobox").selectOption("Does Sam have any allergies?");
    await expect(w.locator(".isl-status")).toContainText("Word matching fails");

    w = await open("planning");
    await w.getByRole("checkbox", { name: "weather" }).check();
    await expect(w.locator("tbody")).toContainText("stuck");
    await expect(w.locator(".isl-status")).toContainText("can't run without weather");

    w = await open("multi-agent-systems");
    await w.getByRole("button", { name: /book the London cafe/ }).click();
    await expect(w.locator(".llm-verdict")).toContainText("a person");
    await w.getByRole("textbox", { name: /customer ticket/ }).fill("Do you have matcha in Tokyo?");
    await expect(w.locator(".ag-feed")).toContainText("Tokyo has 30 matcha");

    for (const slug of ["planning", "evaluating-agents"]) {
      w = await open(slug);
      const overflow = await w.locator(".ag-table").evaluate((t) => t.scrollWidth - (t.parentElement as HTMLElement).clientWidth);
      expect(overflow, `${slug} table fits its box`).toBeLessThanOrEqual(1);
    }
    w = await open("evaluating-agents");
    const k = w.getByRole("slider", { name: /Runs per task/ });
    await k.focus();
    await page.keyboard.press("Home");
    await expect(w.locator(".isl-status")).toContainText("plain success rate");

    w = await open("build-your-own-agent");
    await expect(w.locator(".db-tile").first()).toContainText("$0.00");
    await w.getByRole("checkbox", { name: /Guard/ }).uncheck();
    await expect(w.locator(".db-tile").first()).toContainText("$64.50");
  });
});
