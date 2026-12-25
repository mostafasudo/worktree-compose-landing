/*
 * What the page and its SKILL.md tell people to run. Each test pins a claim a
 * review found wrong, so it cannot come back unnoticed.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { CLAUDE_MCP_ADD, COMMANDS, FAQ, INSTALL, MCP_TOOLS } from "../src/app/lib/content.ts";

const root = path.resolve(import.meta.dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const sources = () => {
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(tsx?|css)$/.test(e.name)) files.push(p);
    }
  };
  walk("src");
  return files;
};
const skill = read("public/SKILL.md");

test("the install is global, so wtc is on PATH for the shell and MCP clients", () => {
  assert.equal(INSTALL, "npm install -g worktree-compose");
  for (const f of [...sources(), "public/SKILL.md"]) {
    assert.doesNotMatch(read(f), /install -D worktree-compose/, f);
  }
});

test("nothing tells people to run `npx wtc` (an unrelated npm package is named wtc)", () => {
  for (const f of sources()) {
    // DemoVideo.tsx explains why the old explainer is off the page.
    if (f.endsWith("DemoVideo.tsx")) continue;
    // llms.ts warns against it; tests/llms.test.mjs checks the text it builds.
    if (f.endsWith(path.join("lib", "llms.ts"))) continue;
    assert.doesNotMatch(read(f), /npx wtc/, f);
  }
  const mentions = skill.split("\n").filter((l) => l.includes("npx wtc"));
  assert.ok(mentions.every((l) => /(Do not use|Never run) `npx wtc`/.test(l)), mentions.join("\n"));
});

test("Claude Code registration is user-scoped, so it works in every project", () => {
  assert.match(CLAUDE_MCP_ADD, /^claude mcp add --scope user wtc -- wtc mcp$/);
  assert.ok(skill.includes(`\`${CLAUDE_MCP_ADD}\``));
  for (const f of [...sources(), "public/SKILL.md"]) {
    assert.doesNotMatch(read(f), /claude mcp add wtc/, f);
  }
});

test("clean says it deletes volumes and points to stop for keeping data", () => {
  const clean = COMMANDS.find((c) => c.name === "clean");
  assert.match(clean.desc, /down -v/);
  assert.match(clean.desc, /deletes their volumes/);
  assert.match(clean.desc, /--keep-worktrees keeps the checkouts but still deletes the volumes/);
  assert.match(clean.desc, /wtc stop --all/);
  // One stack is removed with down, which says it deletes that stack's data.
  assert.match(clean.desc, /wtc down/);
  const down = COMMANDS.find((c) => c.name === "down");
  assert.match(down.desc, /its data is deleted/);
  assert.match(down.desc, /no other stack is touched/);
  assert.match(skill, /`(wtc )?clean` and `(wtc )?prune` delete volumes/);
});

test("SKILL.md documents every command and every MCP tool the page lists", () => {
  for (const c of COMMANDS) assert.ok(skill.includes(`\`wtc ${c.name}`), `wtc ${c.name}`);
  // As the server registers them: every command but skill, mcp and the compose passthrough.
  assert.deepEqual(MCP_TOOLS, [
    "wtc_start",
    "wtc_stop",
    "wtc_restart",
    "wtc_down",
    "wtc_list",
    "wtc_exec",
    "wtc_logs",
    "wtc_promote",
    "wtc_clean",
    "wtc_prune",
    "wtc_doctor",
  ]);
  for (const t of MCP_TOOLS) assert.ok(skill.includes(`\`${t}\``), t);
});

test("the project-name claim is qualified for a custom envFile", () => {
  assert.match(skill, /--env-file \.env\.development/);
});

test("the env file is described as re-copied from main on every start", () => {
  assert.match(skill, /fresh from main/);
});

test("a localhost URL is said to follow the worktree's ports without config", () => {
  assert.match(skill, /`localhost:<port>` values are pointed at the worktree's ports/);
});

test("a hardcoded port is named WTC_<SERVICE>_PORT wherever it is used in a value", () => {
  assert.match(skill, /`WTC_<SERVICE>_PORT`/);
});

test("wtc is said to record a stack's ports and keep them", () => {
  assert.match(skill, /Recorded per worktree in `\.git\/wtc\/state\.json` and kept/);
  // No collision warning or stride advice any more: a taken port moves to the next free one.
  for (const f of sources()) assert.doesNotMatch(read(f), /recommends the smallest portStride/, f);
});

test("the skill says wtc never writes a tracked file", () => {
  assert.match(skill, /Tracked files are never written/);
});

test("agent setups match the wtc README", () => {
  const setup = read("src/app/components/AgentSetup.tsx");
  assert.match(setup, /claude plugin marketplace add mostafasudo\/worktree-compose/);
  assert.match(setup, /claude plugin install worktree-compose@worktree-compose/);
  assert.match(setup, /gemini extensions install https:\/\/github\.com\/mostafasudo\/worktree-compose/);
  assert.match(setup, /codex mcp add wtc -- wtc mcp/);
  assert.match(setup, /code --add-mcp/);
  assert.match(setup, /vscode\.dev\/redirect\?url=vscode%3Amcp%2Finstall/);
});

test("agents are told to use wtc exec, not docker exec with a container name", () => {
  const exec = COMMANDS.find((c) => c.name === "exec");
  assert.match(exec.desc, /docker exec web copied from a project's scripts reaches the main checkout's container/);
  assert.match(skill, /Use `wtc exec` \/ `wtc logs` \/ `wtc compose`, not `docker exec <name>`/);
});

test("the first screen stays short, and the search wording stays on the page as visible text", () => {
  const page = read("src/app/page.tsx").replace(/\s+/g, " ");
  const hero = page.slice(page.indexOf('<header className="hero">'), page.indexOf("</header>"));
  const h1 = hero.slice(hero.indexOf("<h1"), hero.indexOf("</h1>"));
  assert.match(h1, /A database<.*per worktree\./);
  assert.match(h1, /Docker Compose for git worktrees, so one branch&rsquo;s migrations don&rsquo;t break the others\./);
  assert.doesNotMatch(hero, /className="lead"/);
  const body = page.slice(page.indexOf('<main id="main">'));
  for (const words of ["Run one Docker Compose project in several git worktrees", "port is already allocated", "one per AI coding agent"]) {
    assert.ok(body.includes(words), words);
  }
});

test("the shared database comes before ports, and the page says a new database starts empty", () => {
  const page = read("src/app/page.tsx").replace(/\s+/g, " ");
  const main = page.slice(page.indexOf('<header className="hero">'));
  assert.ok(main.indexOf("migration") < main.search(/\bports?\b/), "ports are named before migrations");
  assert.match(page, /A new database starts empty/);
  assert.match(page, /wtc start --seed/);
  assert.match(FAQ[0].q, /own database/);
  assert.match(FAQ[0].a, /outside your compose file, or a volume with a fixed name, is still shared/);
  assert.match(FAQ[1].a, /wtc doesn't run migrations for you/);
});
