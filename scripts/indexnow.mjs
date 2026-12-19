#!/usr/bin/env node
/*
 * Tells IndexNow (Bing, Yandex, Seznam, Naver and the others that share it)
 * that every URL in the live sitemap changed, so new pages are crawled in
 * hours instead of weeks. Bing's index also feeds ChatGPT search and
 * DuckDuckGo. Google does not use IndexNow: it reads the sitemap, submitted
 * in Search Console.
 *
 *   node scripts/indexnow.mjs              # every URL in the sitemap
 *   node scripts/indexnow.mjs /guides/x    # only these paths
 *
 * The key is public by design: IndexNow checks that SITE/<key>.txt holds it.
 */
const SITE = process.env.SITE ?? "https://www.worktree-compose.com";
const KEY = "7a6ef82b8b1d6ce61e7f2bd9f9abf212";

const paths = process.argv.slice(2);
let urls;
if (paths.length) {
  urls = paths.map((p) => new URL(p, SITE).href);
} else {
  const res = await fetch(`${SITE}/sitemap.xml`);
  if (!res.ok) throw new Error(`sitemap: HTTP ${res.status}`);
  urls = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}
const keyCheck = await fetch(`${SITE}/${KEY}.txt`);
if (!keyCheck.ok || (await keyCheck.text()).trim() !== KEY) {
  throw new Error(`${SITE}/${KEY}.txt does not serve the key yet; deploy first.`);
}
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(SITE).host,
    key: KEY,
    keyLocation: `${SITE}/${KEY}.txt`,
    urlList: urls,
  }),
});
// 200 and 202 both mean accepted.
console.log(`IndexNow: HTTP ${res.status} for ${urls.length} URLs`);
if (res.status >= 300) {
  console.error(await res.text());
  process.exit(1);
}
