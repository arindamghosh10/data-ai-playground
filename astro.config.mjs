// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import preact from "@astrojs/preact";

export default defineConfig({
  // Set the real domain once the name is chosen (used for canonical URLs and the sitemap).
  site: "https://example.com",
  integrations: [mdx(), preact()],
  vite: {
    optimizeDeps: { exclude: ["sql.js"] },
  },
});
