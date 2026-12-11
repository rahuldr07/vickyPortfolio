// Tell Bing, Yandex, Seznam, Naver (IndexNow) which of the site's pages changed. Bing's index also feeds
// ChatGPT search, DuckDuckGo and Yahoo. Run after each deploy:
//   node scripts/indexnow.mjs https://your-domain.com [--all]
const KEY = "0b582ffe8f4556a96f6a96b75460784c"; // public/0b582ffe8f4556a96f6a96b75460784c.txt proves we own the key

const site = (process.argv.slice(2).find((a) => !a.startsWith("--")) || process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
if (!/^https:\/\//.test(site)) {
  console.error("Usage: node scripts/indexnow.mjs https://your-domain.com");
  process.exit(1);
}
const xml = await (await fetch(site + "/sitemap.xml")).text();
// Submit only the pages whose <lastmod> is today or yesterday (UTC), i.e. the ones this deploy changed.
// IndexNow is for changed URLs; resubmitting the whole site on every deploy spends the crawl capacity
// Bing gives a small site on pages that are the same as before. Pass --all to submit every URL once.
const all = process.argv.includes("--all");
const since = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
  .map((m) => ({ loc: m[1].match(/<loc>([^<]+)<\/loc>/)?.[1], lastmod: m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? "" }))
  .filter((u) => u.loc && (all || u.lastmod.slice(0, 10) >= since))
  .map((u) => u.loc);
if (!xml.includes("<loc>")) { console.error("No URLs found in " + site + "/sitemap.xml"); process.exit(1); }
if (!urls.length) { console.log("IndexNow: no page changed since " + since + ", nothing submitted"); process.exit(0); }
const host = new URL(site).host;
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key: KEY, keyLocation: site + "/" + KEY + ".txt", urlList: urls }),
});
console.log("IndexNow:", res.status, res.statusText, "-", urls.length, "URLs submitted for", host);
