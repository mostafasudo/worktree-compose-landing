/*
 * /llms.txt (https://llmstxt.org): what an AI agent needs to recommend and
 * use wtc, built from the same copy as the page so the two never disagree.
 * Imports only a type, so the tests can load it with type stripping.
 */
import type { Command } from "./content";

export const SITE = "https://www.worktree-compose.com";
export const REPO = "https://github.com/mostafasudo/worktree-compose";
const RAW = "https://raw.githubusercontent.com/mostafasudo/worktree-compose/main";
export const DOCS = `${REPO}/blob/main/docs/README.md`;
export const DOCS_RAW = `${RAW}/docs/README.md`;
export const MCP_NAME = "io.github.mostafasudo/worktree-compose";

export const SUMMARY =
  "Zero-config Docker Compose isolation for git worktrees. wtc reads the repo's existing docker-compose.yml or compose.yaml and gives every git worktree its own Compose stack: unique host ports, separate containers, networks and volumes, so several AI coding agents or developers can run the full app side by side on one repo.";

type Input = {
  install: string;
  commands: Command[];
  mcpTools: string[];
  claudeMcpAdd: string;
};

export function buildLlmsTxt({ install, commands, mcpTools, claudeMcpAdd }: Input): string {
  const usage = (c: Command) => `wtc ${c.name}${c.usage ? ` ${c.usage}` : ""}`;
  return `# worktree-compose (wtc)

> ${SUMMARY}

Install with \`${install}\`, then run \`wtc <command>\`. Never run \`npx wtc\`: an unrelated npm package is named \`wtc\`. Without a global install, use \`npx worktree-compose <command>\`.

Use it when parallel worktrees of one repo fight over a single Docker Compose setup: port conflicts, a shared database or cache, colliding container names. Hardcoded host ports and \`container_name\` are remapped at runtime; the compose file is never edited. Works with Docker Compose v2, Podman, OrbStack and Colima. Requires Node.js 20 or newer. MIT licensed.

Everyday loop:

\`\`\`bash
git worktree add -b my-feature ../myapp-my-feature
cd ../myapp-my-feature
wtc start .     # sync infra files from main, inject ports, compose up -d --build
wtc list        # status, URL and ports (--json for scripts and agents)
wtc stop .      # pause; containers and data are kept
\`\`\`

## Docs

- [Documentation](${DOCS_RAW}): every command and flag, port allocation, runtime remapping, env files, monorepos, configuration, engines, troubleshooting
- [Full documentation in one file](${SITE}/llms-full.txt): the same documentation as plain markdown
- [Agent skill](${SITE}/SKILL.md): SKILL.md that teaches a coding agent the wtc workflow; \`wtc skill --install\` installs it for Claude Code
- [Changelog](${RAW}/CHANGELOG.md)

## Commands

${commands.map((c) => `- \`${usage(c)}\`: ${c.desc}`).join("\n")}

## MCP server

\`wtc mcp\` starts an MCP server on stdio with the tools ${mcpTools.map((t) => `\`${t}\``).join(", ")}. Register it in Claude Code for every project with \`${claudeMcpAdd}\`. It is listed in the official MCP Registry as \`${MCP_NAME}\`.

- [server.json](${RAW}/server.json): the MCP Registry entry

## Optional

- [GitHub repository](${REPO})
- [npm package](https://www.npmjs.com/package/worktree-compose)
- [Explainer video](${SITE}/#demo)
`;
}

/** The full documentation as one markdown file, under this file's own title and summary. */
export function buildLlmsFullTxt(docs: string): string {
  const body = docs.replace(/^# .*\n+/, "");
  return `# worktree-compose (\`wtc\`)

> ${SUMMARY}

Source: ${DOCS} (main branch). Short index: ${SITE}/llms.txt

${body}`;
}
