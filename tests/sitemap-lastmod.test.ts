import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { pageFiles, pageHash } from "../scripts/lastmod.mjs";

const manifest: Record<string, { hash: string; date: string }> = JSON.parse(
  readFileSync(path.join(__dirname, "..", "site-pages", "lastmod.json"), "utf8"),
);

describe("sitemap lastmod manifest", () => {
  it("lists every page in site-pages and nothing else", () => {
    expect(Object.keys(manifest).sort()).toEqual(pageFiles());
  });

  it("is up to date with each page's HTML (run `npm run site:lastmod` after editing pages)", () => {
    const stale = pageFiles().filter((file) => manifest[file]?.hash !== pageHash(file));
    expect(stale).toEqual([]);
  });

  it("holds plain calendar dates that are not in the future", () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const { date } of Object.values(manifest)) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(date <= today).toBe(true);
    }
  });
});
