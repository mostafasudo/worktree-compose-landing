---
title: "wtc mcp: the MCP server for AI coding agents"
description: wtc mcp starts the worktree-compose MCP server on stdio, so an AI agent can start its worktree's stack, wait until healthy, run commands and read logs.
nav: wtc mcp
order: 14
updated: 2026-12-19
---
`wtc mcp` starts the [worktree-compose](/) MCP server on stdio, so an AI coding agent working in a worktree can start its own stack, wait until it is healthy, run commands in it, read its logs and remove it.

```text
wtc mcp
```

The server works on the git repository of the directory it starts in. It is listed in the official [MCP Registry](https://registry.modelcontextprotocol.io) as `io.github.mostafasudo/worktree-compose`, and on [Glama](https://glama.ai/mcp/servers/mostafasudo/worktree-compose).

## Setup

A setup that runs `wtc` needs it on your PATH: `npm install -g worktree-compose`.

**Claude Code**, for every project:

```bash
claude mcp add --scope user wtc -- wtc mcp
```

Without `--scope user`, Claude Code registers it for the current project only. Or share it with your team through a project `.mcp.json`:

```json
{
  "mcpServers": {
    "wtc": { "command": "wtc", "args": ["mcp"] }
  }
}
```

Or install the Claude Code plugin, which adds the MCP server and the [agent skill](/docs/skill) in one step. It runs the server with `npx`, pinned to the release the plugin came with, so it needs no global install:

```bash
claude plugin marketplace add mostafasudo/worktree-compose
claude plugin install worktree-compose@worktree-compose
```

**Gemini CLI**: the extension adds the MCP server and the agent skill:

```bash
gemini extensions install https://github.com/mostafasudo/worktree-compose
```

**VS Code**: [install in VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522wtc%2522%252C%2522type%2522%253A%2522stdio%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522worktree-compose%2522%252C%2522mcp%2522%255D%257D), or:

```bash
code --add-mcp '{"name":"wtc","type":"stdio","command":"wtc","args":["mcp"]}'
```

**Codex**:

```bash
codex mcp add wtc -- wtc mcp
```

Or by hand in `~/.codex/config.toml`:

```toml
[mcp_servers.wtc]
command = "wtc"
args = ["mcp"]
```

**Cursor**: `.cursor/mcp.json`, with the same JSON as `.mcp.json` above.

**Without a global install**, use `npx` with the package name `worktree-compose` (an unrelated npm package is named `wtc`):

```json
{ "command": "npx", "args": ["-y", "worktree-compose", "mcp"] }
```

After upgrading `wtc`, restart your MCP client so it runs the new version.

## Tools

The usual loop: `wtc_start` (returns when the stack is ready, with its ports), `wtc_list` for URLs and per-service state, `wtc_exec` to run commands, `wtc_logs` when something fails, `wtc_down` when the stack is no longer needed.

| Tool | Parameters | What it does | Safety |
|------|-----------|--------------|--------|
| `wtc_start` | `indices`, `all`, `services`, `allServices`, `wait` (default true), `waitTimeoutSeconds` (default 300), `seed`, `build` (default true), `envFile`, `workspaces` | Same as `wtc start --wait`; the last content item is JSON with the started stacks and their ports | not destructive |
| `wtc_stop` | `indices`, `all` | Same as `wtc stop` | **destructive**: stops running services; keeps containers and volumes |
| `wtc_restart` | same as `wtc_start` | Same as `wtc restart --wait` | **destructive**: stops running services and recreates changed ones; keeps volumes |
| `wtc_down` | `indices`, `all`, `keepVolumes` | Same as `wtc down` | **destructive**: deletes the stack's volumes |
| `wtc_list` | `indices` | The JSON array of `wtc list --json` | read-only |
| `wtc_exec` | `service`, `command` (string array), `worktree`, `timeoutSeconds` (default 600) | Runs the command in the running service container, no TTY, no shell; returns its exit code and output tail | **destructive**: the command can delete data in the container or reach the network |
| `wtc_logs` | `services`, `worktree`, `tail` (default 100), `since` | The end of the stack's logs | read-only |
| `wtc_promote` | `index`, `force` | Same as `wtc promote`, into the checkout the server runs in | **destructive**: overwrites and deletes files |
| `wtc_clean` | `force`, `keepWorktrees`, `dryRun`, `sweep` | Same as `wtc clean` | **destructive**: deletes volumes, removes worktrees |
| `wtc_prune` | `dryRun` | Same as `wtc prune` | **destructive**: deletes removed worktrees' volumes |
| `wtc_doctor` | none | Same checks as `wtc doctor`, as JSON | read-only |

`indices`, `index` and `worktree` take selectors: a JSON number is always an index; a string can be an index, branch, directory name, path, or `.`. Omit them for the worktree the server runs in; from the main checkout, start, stop and restart then act on every worktree, and `wtc_down`, `wtc_exec` and `wtc_logs` need one named.

## How the tools behave

- `wtc_start` and `wtc_restart` wait for the stack. When a service is unhealthy or exits with an error, or the time is up, the result is `isError: true` with those services and their last log lines. `wait: false` returns right after `compose up`.
- Tools that change stacks or files run one at a time, so a client retry can't launch a second `compose up`.
- stdout carries only JSON-RPC; all logging goes to stderr.

## Related commands

- [wtc skill](/docs/skill): the agent skill that teaches the workflow
- [wtc start](/docs/start), [wtc exec](/docs/exec), [wtc logs](/docs/logs), [wtc down](/docs/down): the commands behind the agent's loop

## FAQ

### Why does my MCP client say "upgrade wtc"?

An older `wtc`, often a cached install the client started, met a registry written by a newer one. Run `npm install -g worktree-compose@latest` and restart the client.

### Can an agent delete my data through the MCP server?

`wtc_exec`, `wtc_stop`, `wtc_restart`, `wtc_down`, `wtc_clean`, `wtc_prune` and `wtc_promote` are annotated as destructive, so clients can ask before running them. `wtc_exec` runs any command in a service container, which can delete data there. `wtc_stop`, `wtc_start` and `wtc_restart` keep volumes.
