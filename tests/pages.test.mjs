/*
 * The guides, agent, stack, comparison and command pages in content/: what
 * they claim and how they link. Each test pins a rule the pages must keep.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { faqOf, parseBlocks, parseDoc, plain } from "../src/app/lib/markdown.ts";
import { COMMANDS, FAQ, HOME_FAQ } from "../src/app/lib/content.ts";

const root = path.resolve(import.meta.dirname, "..");
const SECTIONS = ["guides", "agents", "stacks", "compare", "docs"];
const pages = SECTIONS.flatMap((section) =>
  fs
    .readdirSync(path.join(root, "content", section))
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const src = fs.readFileSync(path.join(root, "content", section, f), "utf8");
      return { section, slug: f.replace(/\.md$/, ""), src, ...parseDoc(src) };
    }),
);
const all = [...pages.map((p) => [`${p.section}/${p.slug}`, p.src]), ["index.md", fs.readFileSync(path.join(root, "content/index.md"), "utf8")]];

test("every page has a title, a description of search-result length and a first sentence that names wtc", () => {
  assert.ok(pages.length >= 40, `${pages.length} pages`);
  for (const p of pages) {
    const id = `${p.section}/${p.slug}`;
    assert.ok(p.meta.title && p.meta.title.length <= 70, `${id}: title`);
    assert.ok(p.meta.description && p.meta.description.length >= 80 && p.meta.description.length <= 170, `${id}: description is ${p.meta.description?.length}`);
    const first = p.blocks.find((b) => b.t === "p");
    assert.ok(first, `${id}: no paragraph`);
    assert.match(plain(first.c), /worktree-compose|wtc/, `${id}: first paragraph does not name the tool`);
  }
});

test("every command has a docs page", () => {
  for (const c of COMMANDS) assert.ok(pages.some((p) => p.section === "docs" && p.slug === c.name), c.name);
});

test("internal links point at pages that exist", () => {
  const exists = new Set(["/", ...SECTIONS.map((s) => `/${s}`), ...pages.map((p) => `/${p.section}/${p.slug}`)]);
  for (const [id, src] of all) {
    for (const m of src.matchAll(/\]\((\/[^)#\s]*)(#[^)]*)?\)/g)) {
      if (/\.(md|txt)$/.test(m[1])) continue;
      assert.ok(exists.has(m[1]), `${id} links to ${m[1]}`);
    }
  }
  for (const f of [...FAQ, ...HOME_FAQ]) assert.ok(exists.has(f.href), f.href);
});

test("nothing tells people to run `npx wtc`, and nothing names what must stay unnamed", () => {
  for (const [id, src] of all) {
    for (const line of src.split("\n").filter((l) => l.includes("npx wtc"))) {
      assert.match(line, /(never|Never|not|Don't|don't).{0,40}`npx wtc`|`npx wtc`.{0,60}(unrelated|different)/, `${id}: ${line}`);
    }
    assert.doesNotMatch(src, /docktree|worktrunk|ample(market|dash)/i, id);
    assert.doesNotMatch(src, /Generated (by|with) Claude/i, id);
    assert.doesNotMatch(src, /—/, `${id}: em dash`);
  }
});

test("hooks that run wtc start never run it from the main checkout", () => {
  for (const p of pages.filter((p) => p.section === "agents")) {
    for (const b of p.blocks.filter((b) => b.t === "code" && /rev-parse --git-dir/.test(b.v))) {
      assert.match(b.v, /--git-common-dir/, `${p.slug}: guard compares git dirs`);
    }
    // Teardown of one worktree is down, never clean (which removes every stack).
    assert.doesNotMatch(p.src, /archive[^\n]*worktree-compose clean/i, p.slug);
  }
});

test("the markdown reader handles what the pages use", () => {
  const b = parseBlocks(
    "## A `b` c\n\nText with **bold**, `code` and [a link](/x).\n\n```bash\nwtc start\n```\n\n- one\n- two\n\n| a | b |\n|---|---|\n| `x\\|y` | 2 |\n\n## FAQ\n\n### Why?\n\nBecause.\n",
  );
  assert.deepEqual(
    b.map((x) => x.t),
    ["h", "p", "code", "ul", "table", "h", "h", "p"],
  );
  assert.equal(b[0].id, "a-b-c");
  assert.equal(b[2].v, "wtc start");
  assert.equal(plain(b[4].rows[0][0]), "x|y");
  assert.deepEqual(faqOf(b), [{ q: "Why?", a: "Because." }]);
});
