import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { allTopics, findTopic, goals, neighbours, nextTopic, tracks } from "../../src/lib/course";

describe("curriculum", () => {
  it("has unique track ids and unique topic ids", () => {
    expect(new Set(tracks.map((t) => t.id)).size).toBe(tracks.length);
    const ids = allTopics().map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses URL-safe slugs", () => {
    for (const t of allTopics()) expect(t.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("only references real tracks in goals", () => {
    const known = new Set(tracks.map((t) => t.id));
    for (const g of goals) for (const id of g.tracks ?? []) expect(known.has(id), `${g.id} → ${id}`).toBe(true);
  });

  it("lists every MDX topic file in the curriculum", () => {
    const root = join(import.meta.dirname, "../../src/content/topics");
    for (const track of readdirSync(root)) {
      for (const file of readdirSync(join(root, track)).filter((f) => f.endsWith(".mdx"))) {
        const id = `${track}/${file.replace(/\.mdx$/, "")}`;
        expect(findTopic(id), `${id} is missing from curriculum.ts`).toBeDefined();
      }
    }
  });
});

describe("navigation helpers", () => {
  it("finds neighbours inside a track", () => {
    const { prev, next } = neighbours("sql/group-by");
    expect(prev?.id).toBe("sql/order-by");
    expect(next?.id).toBe("sql/having");
  });

  it("returns the first ready, unfinished topic in road order", () => {
    const ready = new Set(["sql/group-by", "sql/having", "python/loops"]);
    expect(nextTopic(ready, new Set())?.id).toBe("python/loops");
    expect(nextTopic(ready, new Set(["python/loops"]))?.id).toBe("sql/group-by");
    expect(nextTopic(ready, new Set(), ["sql"])?.id).toBe("sql/group-by");
    expect(nextTopic(ready, ready)).toBeUndefined();
  });
});
