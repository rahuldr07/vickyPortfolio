// Record when each page in site-pages/ last changed, for <lastmod> in the sitemap.
// File times are useless for this: every deploy checks the repository out afresh, so each page
// would claim to have changed on the day of the deploy. This keeps a hash and a date per page in
// site-pages/lastmod.json and moves a page's date only when its HTML changes.
//   node scripts/lastmod.mjs          update the dates of changed pages (run before committing pages)
//   node scripts/lastmod.mjs --check  exit 1 if a page changed without its date being updated
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pagesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "site-pages");
const manifestPath = path.join(pagesDir, "lastmod.json");

// Line endings differ between a Windows checkout and the build server; hash the text without them.
export const pageHash = (file) =>
  createHash("sha256").update(readFileSync(path.join(pagesDir, file), "utf8").replaceAll("\r\n", "\n")).digest("hex").slice(0, 16);

export const pageFiles = () =>
  readdirSync(pagesDir, { recursive: true })
    .map((f) => String(f).replaceAll("\\", "/"))
    .filter((f) => f.endsWith(".html"))
    .sort();

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const old = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};
  const today = new Date().toISOString().slice(0, 10);
  const next = {};
  const changed = [];
  for (const file of pageFiles()) {
    const hash = pageHash(file);
    if (old[file]?.hash === hash) next[file] = old[file];
    else {
      next[file] = { hash, date: today };
      changed.push(file);
    }
  }
  if (process.argv.includes("--check")) {
    if (changed.length) {
      console.error(`lastmod.json is out of date for ${changed.length} page(s): ${changed.slice(0, 5).join(", ")}. Run: npm run site:lastmod`);
      process.exit(1);
    }
    console.log("lastmod.json matches all", Object.keys(next).length, "pages");
  } else {
    writeFileSync(manifestPath, JSON.stringify(next, null, 1) + "\n");
    console.log(`lastmod: ${changed.length} page(s) dated ${today}, ${Object.keys(next).length - changed.length} unchanged`);
  }
}
