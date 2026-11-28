import { expect, test, type Page } from "@playwright/test";

/** Scroll a section into view and wait until its interactive island has loaded. */
async function ready(page: Page, section: string) {
  await page.locator(section).scrollIntoViewIfNeeded();
  await page.locator(`${section} astro-island:not([ssr])`).first().waitFor();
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
  await expect(page).toHaveURL(/\/topics\/sql\/select\/$/);
  await noSideScroll(page);
  await page.getByRole("button", { name: "Mark as complete" }).click();
  await expect(page.locator("#donePill")).toBeVisible();
  await page.goto("/topics/");
  await expect(page.locator('a.topic[data-id="sql/select"]')).toHaveClass(/done/);
  await page.goto("/road/");
  await expect(page.locator("#continue")).toContainText("WHERE");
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

test("theme toggle switches to dark", async ({ page }) => {
  await page.goto("/");
  await page.locator("#themeBtn").click();
  await page.locator("#themeBtn").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

for (const slug of ["select", "where", "order-by", "group-by", "having", "joins"]) {
  test(`SQL topic "${slug}" works end to end`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/topics/sql/${slug}/`);
    await noSideScroll(page);

    // Animation runs to its last step.
    await ready(page, "#idea");
    await page.locator("#idea").getByRole("button", { name: /Explain with animation/ }).click();
    const next = page.locator("#idea").getByRole("button", { name: "Next →" });
    while (await next.isVisible()) await next.click();
    await expect(page.locator("#idea").getByRole("button", { name: "↺ Replay" })).toBeVisible();

    // The editor's starting query runs without an error.
    await page.locator("#code .pg-editor").scrollIntoViewIfNeeded();
    await page.locator("#code astro-island:not([ssr]) .pg-editor").waitFor();
    await page.locator("#code").getByRole("button", { name: "▶ Run" }).click();
    await expect(page.locator("#code .isl-result")).toBeVisible();
    await expect(page.locator("#code .isl-error")).toHaveCount(0);

    // Every pattern runs without an error.
    await ready(page, "#patterns");
    for (const tab of await page.locator("#patterns [role=tab]").all()) {
      await tab.click();
      await expect(page.locator("#patterns .isl-result")).toBeVisible();
      await expect(page.locator("#patterns .isl-error")).toHaveCount(0);
    }
    await noSideScroll(page);
    expect(errors).toEqual([]);
  });
}
