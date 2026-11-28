import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

/** One MDX file per topic: src/content/topics/<track>/<slug>.mdx → id "<track>/<slug>". */
const topics = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/topics" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    minutes: z.number().int().positive(),
    level: z.enum(["Beginner", "Intermediate", "Advanced"]),
    /** Topic ids the learner should know first, e.g. "sql/select". */
    prereqs: z.array(z.string()).default([]),
  }),
});

export const collections = { topics };
