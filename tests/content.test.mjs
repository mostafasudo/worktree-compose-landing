/*
 * What the page and its SKILL.md tell people to run. Each test pins a claim a
 * review found wrong, so it cannot come back unnoticed.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { CLAUDE_MCP_ADD, COMMANDS, INSTALL, MCP_TOOLS } from "../src/app/lib/content.ts";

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
  const page = read("src/app/page.tsx");
  assert.match(page, /--env-file \.env\.development/);
  assert.match(skill, /--env-file \.env\.development/);
});

test("the env file is described as re-copied from main on every start", () => {
  const page = read("src/app/page.tsx");
  assert.doesNotMatch(page, /everything else stays as it was/);
  assert.match(page, /copy is made fresh on every start/);
  assert.match(skill, /fresh from main/);
});

test("a localhost URL is said to follow the worktree's ports without config", () => {
  const page = read("src/app/page.tsx");
  // wtc 2 rewrites localhost:<port> values itself: the page must not send people to envOverrides for that.
  assert.doesNotMatch(page, /"DATABASE_URL": "postgresql:\/\/app:app@localhost:\\\$\{POSTGRES_PORT\}\/app"/);
  assert.doesNotMatch(page, /one line of config/);
  assert.match(page, /DATABASE_URL=postgresql:\/\/app:app@localhost:25435\/app/);
  assert.match(page, /points\{" "\}\s+<code>localhost<\/code> URLs at them/);
  assert.match(skill, /`localhost:<port>` values are pointed at the worktree's ports/);
});

test("a hardcoded port is named WTC_<SERVICE>_PORT wherever it is used in a value", () => {
  const page = read("src/app/page.tsx");
  assert.match(page, /\$\{WTC_NGINX_PORT\}/);
  assert.doesNotMatch(page, /give it a variable/);
  assert.match(skill, /`WTC_<SERVICE>_PORT`/);
});

test("wtc is said to record a stack's ports and keep them", () => {
  const page = read("src/app/page.tsx");
  assert.match(page, /index, Compose project name and ports, and keeps them/);
  assert.doesNotMatch(page, /ports follow from the index/);
  assert.match(skill, /Recorded per worktree in `\.git\/wtc\/state\.json` and kept/);
  // No collision warning or stride advice any more: a taken port moves to the next free one.
  for (const f of sources()) assert.doesNotMatch(read(f), /recommends the smallest portStride/, f);
});

test("the page says wtc never changes a tracked file, and the skill says how", () => {
  assert.match(read("src/app/page.tsx"), /A file your branch\s+tracks is never changed/);
  assert.match(skill, /Tracked files are never written/);
});

test("agents are told to use wtc exec, not docker exec with a container name", () => {
  const exec = COMMANDS.find((c) => c.name === "exec");
  assert.match(exec.desc, /docker exec web copied from a project's scripts reaches the main checkout's container/);
  assert.match(skill, /Use `wtc exec` \/ `wtc logs` \/ `wtc compose`, not `docker exec <name>`/);
});
