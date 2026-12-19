#!/usr/bin/env node
/*
 * Where worktree-compose ranks for every query in seo/queries.json.
 *
 *   BRAVE_SEARCH_API_KEY=... node scripts/serp.mjs          # writes seo/positions/<date>-brave.json
 *   BRAVE_SEARCH_API_KEY=... node scripts/serp.mjs --dry    # prints only
 *
 * Uses the Brave Search API (free tier: https://brave.com/search/api/), the
 * same kind of independent index many AI search tools read. Positions are
 * 1-10 or null, with the top 10 URLs kept so a change can be explained.
 * The table compares with the newest earlier file from the same engine.
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const KEY = process.env.BRAVE_SEARCH_API_KEY;
if (!KEY) {
  console.error("Set BRAVE_SEARCH_API_KEY (https://brave.com/search/api/).");
  process.exit(2);
}
const { ours, clusters } = JSON.parse(fs.readFileSync(path.join(root, "seo/queries.json"), "utf8"));
const isOurs = (url) => ours.some((o) => url.replace(/^https?:\/\/(www\.)?/, "").startsWith(o.replace(/^www\./, "")));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
for (const c of clusters) {
  for (const query of c.queries) {
    const url = `https://api.search.brave.com/res/v1/web/search?count=10&country=us&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: { Accept: "application/json", "X-Subscription-Token": KEY } });
    if (!res.ok) throw new Error(`${query}: HTTP ${res.status}`);
    const top10 = ((await res.json()).web?.results ?? []).slice(0, 10).map((r) => r.url);
    const n = top10.findIndex(isOurs);
    results.push({ cluster: c.id, target: c.page, query, our_position: n < 0 ? null : n + 1, our_url: n < 0 ? null : top10[n], top10 });
    await sleep(1100); // free tier: 1 request per second
  }
}

const date = new Date().toISOString().slice(0, 10);
const dir = path.join(root, "seo/positions");
const previous = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith("-brave.json") && !f.startsWith(date))
  .sort()
  .at(-1);
const before = previous ? JSON.parse(fs.readFileSync(path.join(dir, previous), "utf8")).results : [];
const was = (q) => before.find((r) => r.query === q)?.our_position ?? null;

const fmt = (p) => (p == null ? "-" : String(p));
console.log(`query${" ".repeat(51)}${previous ? previous.slice(0, 10) : "before"}  ${date}`);
for (const r of results) console.log(`${r.query.padEnd(56)}${fmt(was(r.query)).padEnd(12)}${fmt(r.our_position)}`);
const top10 = results.filter((r) => r.our_position != null).length;
console.log(`\nIn the top 10 for ${top10} of ${results.length} queries.`);

if (!process.argv.includes("--dry")) {
  const file = path.join(dir, `${date}-brave.json`);
  fs.writeFileSync(file, JSON.stringify({ date, engine: "Brave Search API (US)", results }, null, 2) + "\n");
  console.log(`Wrote ${path.relative(root, file)}`);
}
