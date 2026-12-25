/*
 * /llms.txt (https://llmstxt.org): what an AI agent needs to recommend and
 * use wtc, built from the same copy as the page so the two never disagree.
 * Imports only a type, so the tests can load it with type stripping.
 */
import type { Command, Faq } from "./content";

export const SITE = "https://www.worktree-compose.com";
export const REPO = "https://github.com/mostafasudo/worktree-compose";
const RAW = "https://raw.githubusercontent.com/mostafasudo/worktree-compose/main";
export const DOCS = `${REPO}/blob/main/docs/README.md`;
export const DOCS_RAW = `${RAW}/docs/README.md`;
export const MCP_NAME = "io.github.mostafasudo/worktree-compose";

export const SUMMARY =
  "Zero-config Docker Compose isolation for git worktrees. wtc reads the repo's existing docker-compose.yml or compose.yaml and gives every git worktree its own Compose stack: its own database, containers, networks, volumes and host ports. A migration run in one worktree does not touch the others, and several AI coding agents or developers can run the full app side by side on one repo.";

export type PageRef = { section: string; slug: string; title: string; description: string };

type Input = {
  install: string;
  commands: Command[];
  mcpTools: string[];
  claudeMcpAdd: string;
  faq?: Faq[];
  pages?: PageRef[];
  sections?: Record<string, { title: string }>;
};

const pageLink = (p: PageRef) => `- [${p.title}](${SITE}/${p.section}/${p.slug}.md): ${p.description}`;

export function buildLlmsTxt({
  install,
  commands,
  mcpTools,
  claudeMcpAdd,
  faq = [],
  pages = [],
  sections = {},
}: Input): string {
  const usage = (c: Command) => `wtc ${c.name}${c.usage ? ` ${c.usage}` : ""}`;
  return `# worktree-compose (wtc)

> ${SUMMARY}

Install with \`${install}\`, then run \`wtc <command>\`. Never run \`npx wtc\`: an unrelated npm package is named \`wtc\`. Without a global install, use \`npx worktree-compose <command>\`.

Use it when parallel worktrees of one repo share one dev database, so a migration on one branch breaks the others, or fight over a single Docker Compose setup: a shared cache, port conflicts, colliding container names. The database has to run in the compose file; one outside it stays shared. A new worktree database starts empty and wtc runs no migrations itself: run them with \`wtc exec\`, or copy the main checkout's volumes with \`wtc start --seed\`. Hardcoded host ports, \`container_name\` and fixed subnets are remapped at runtime; the compose file and every other tracked file are never edited. Each stack keeps its host ports, untracked env files and bind-mounted certificates are copied into the worktree, and \`localhost:<port>\` env values follow the worktree's ports. Works with Docker Compose v2, Podman, OrbStack, Colima and Kiri. Requires Node.js 20 or newer. MIT licensed.

Everyday loop, from inside a worktree (a command without a worktree acts on the one it runs in):

\`\`\`bash
git worktree add -b my-feature ../myapp-my-feature
cd ../myapp-my-feature
wtc start --wait        # ports, env files, compose up -d --build; returns when every service is healthy
wtc list . --json       # ports, URL, and each service's state and health
wtc exec web bin/test   # a command in this worktree's own container
wtc logs web --tail 50  # why a service fails
wtc down                # remove this stack and its volumes
\`\`\`

Read a worktree's ports from \`wtc list\`, never from the compose file. Use \`wtc exec\` rather than \`docker exec <name>\`: container names in a project's scripts belong to the main checkout's stack.

${
  faq.length
    ? `## Questions and answers

${faq.map((f) => `### ${f.q}\n\n${f.a} More: ${SITE}${f.href}`).join("\n\n")}

`
    : ""
}${Object.entries(sections)
  .map(([key, s]) => {
    const list = pages.filter((p) => p.section === key);
    return list.length ? `## ${s.title}\n\n${list.map(pageLink).join("\n")}\n\n` : "";
  })
  .join("")}## Docs

- [Documentation](${DOCS_RAW}): every command and flag, port allocation, runtime remapping, file sync, env files, heavy stacks (service selection, shared services, seeded volumes), monorepos, configuration, engines, troubleshooting
- [Full documentation in one file](${SITE}/llms-full.txt): the same documentation as plain markdown
- [Agent skill](${SITE}/SKILL.md): SKILL.md that teaches a coding agent the wtc workflow; \`wtc skill --install\` installs it for Claude Code
- [Changelog](${RAW}/CHANGELOG.md)

## Commands

${commands.map((c) => `- \`${usage(c)}\`: ${c.desc}`).join("\n")}

## MCP server

\`wtc mcp\` starts an MCP server on stdio with the tools ${mcpTools.map((t) => `\`${t}\``).join(", ")}. Register it in Claude Code for every project with \`${claudeMcpAdd}\`, or install the Claude Code plugin (MCP server and agent skill) with \`claude plugin marketplace add mostafasudo/worktree-compose\` then \`claude plugin install worktree-compose@worktree-compose\`. Gemini CLI: \`gemini extensions install https://github.com/mostafasudo/worktree-compose\`. Codex: \`codex mcp add wtc -- wtc mcp\`. VS Code: \`code --add-mcp '{"name":"wtc","type":"stdio","command":"wtc","args":["mcp"]}'\`. It is listed in the official MCP Registry as \`${MCP_NAME}\`.

- [server.json](${RAW}/server.json): the MCP Registry entry

## Optional

- [GitHub repository](${REPO})
- [npm package](https://www.npmjs.com/package/worktree-compose)
- [Explainer video](${SITE}/#demo)
`;
}

/** The full documentation as one markdown file, under this file's own title and summary, then every guide. */
export function buildLlmsFullTxt(docs: string, guides: (PageRef & { body: string })[] = []): string {
  const body = docs.replace(/^# .*\n+/, "");
  // Guides go under one H2 each, their own headings pushed a level down, so the file keeps one H1.
  const extra = guides
    .map(
      (g) =>
        `## ${g.title}\n\nSource: ${SITE}/${g.section}/${g.slug}\n\n${g.body.replace(/^(#{2,5}) /gm, "#$1 ").trim()}\n`,
    )
    .join("\n");
  return `# worktree-compose (\`wtc\`)

> ${SUMMARY}

Source: ${DOCS} (main branch). Short index: ${SITE}/llms.txt

${body}${extra ? `\n${extra}` : ""}`;
}
