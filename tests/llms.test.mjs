/*
 * /llms.txt and /llms-full.txt: what AI agents read about wtc. Built from the
 * page's own copy, so these pin that nothing gets lost or contradicted.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { CLAUDE_MCP_ADD, COMMANDS, INSTALL, MCP_TOOLS } from "../src/app/lib/content.ts";
import { DOCS, MCP_NAME, SITE, buildLlmsFullTxt, buildLlmsTxt } from "../src/app/lib/llms.ts";

const llms = buildLlmsTxt({
  install: INSTALL,
  commands: COMMANDS,
  mcpTools: MCP_TOOLS,
  claudeMcpAdd: CLAUDE_MCP_ADD,
});

test("follows the llms.txt shape: one H1, then a blockquote summary", () => {
  const lines = llms.split("\n");
  assert.equal(lines[0], "# worktree-compose (wtc)");
  assert.equal(lines.filter((l) => l.startsWith("# ")).length, 1);
  assert.match(lines[2], /^> \S/);
});

test("gives the global install and every command, MCP tool and the Claude Code registration", () => {
  assert.ok(llms.includes(`\`${INSTALL}\``));
  for (const c of COMMANDS) assert.ok(llms.includes(`- \`wtc ${c.name}`), c.name);
  for (const t of MCP_TOOLS) assert.ok(llms.includes(`\`${t}\``), t);
  assert.ok(llms.includes(`\`${CLAUDE_MCP_ADD}\``));
  assert.ok(llms.includes(MCP_NAME));
});

test("only mentions `npx wtc` to warn against it", () => {
  const mentions = llms.split("\n").filter((l) => l.includes("npx wtc"));
  assert.ok(mentions.length > 0);
  assert.ok(mentions.every((l) => /Never run `npx wtc`/.test(l)), mentions.join("\n"));
});

test("every link is absolute, so it works wherever the file is read", () => {
  const links = [...llms.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  assert.ok(links.length >= 8);
  for (const l of links) assert.match(l, /^https:\/\//, l);
  assert.ok(links.includes(`${SITE}/SKILL.md`));
  assert.ok(links.includes(`${SITE}/llms-full.txt`));
});

test("llms-full.txt is the docs under one H1, citing where they come from", () => {
  const docs = `# worktree-compose documentation\n\nThe full reference.\n\n\`\`\`bash\nnpm install -g worktree-compose\n\`\`\`\n\n## Why wtc?\n\nText.\n`;
  const full = buildLlmsFullTxt(docs);
  assert.ok(full.startsWith("# worktree-compose (`wtc`)\n"));
  assert.equal(full.split("\n").filter((l) => l.startsWith("# ")).length, 1);
  assert.ok(full.includes(DOCS), "cites the docs page");
  assert.match(full, /The full reference\./);
  assert.match(full, /## Why wtc\?\n\nText\./);
  assert.match(full, /npm install -g worktree-compose/);
});
