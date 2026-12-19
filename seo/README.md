# Search positions

Where worktree-compose shows up when people search for the problem it solves.

- `queries.json`: the query set, grouped into clusters, each with the page meant to rank for it.
- `positions/`: one JSON file per measurement: every query, our best position in the top 10 (or `null`) and the top 10 URLs.
- `../scripts/serp.mjs`: re-runs the whole set through the Brave Search API and prints the change since the last run.

```bash
BRAVE_SEARCH_API_KEY=... node scripts/serp.mjs
```

## Baseline, 2026-12-19

| File | Engine | In top 10 |
|---|---|---|
| `positions/2026-12-19-websearch.json` | the web search tool AI assistants use (US) | 5 of 47, all through a Product Hunt page; the site, repo and npm page in none |
| `positions/2026-12-19-google-bing-spot.json` | Google and Bing, in a browser | Google: #1 for the name and the three "git worktree docker compose" queries, nothing else. Bing: #1 for the name only |

The site was already on Google (Search Console's URL inspection: indexed, found through DevHunt and a ringmod.ai article), but it was one page whose text never used the words of the other queries, and Bing had not crawled it. The engines AI assistants search through mostly saw Product Hunt.

What changed that day: Search Console verified with the sitemap submitted, IndexNow on every deploy (Bing, which ChatGPT search and DuckDuckGo use), and 46 pages, one per cluster. Re-run the script after a week or two; new pages usually take that long to rank.
