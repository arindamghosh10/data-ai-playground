import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

// Use the machine's preinstalled Chromium when there is one (cloud/dev containers).
const executablePath = process.env.PW_CHROMIUM ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const launchOptions = executablePath ? { executablePath } : {};

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // Each Python test starts its own Python runtime, which is CPU-heavy; 2 at a time keeps timings stable.
  workers: 2,
  reporter: "list",
  use: { baseURL: "http://localhost:4321", trace: "off" },
  webServer: { command: "npm run build && npx astro preview --port 4321 --ignore-lock", url: "http://localhost:4321", reuseExistingServer: true, timeout: 120_000 },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], launchOptions } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions } },
  ],
});
