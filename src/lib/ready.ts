import { getCollection } from "astro:content";

/** Ids of topics that have content (an MDX file). Build-time only. */
export async function readyIds(): Promise<Set<string>> {
  return new Set((await getCollection("topics")).map((e) => e.id));
}
