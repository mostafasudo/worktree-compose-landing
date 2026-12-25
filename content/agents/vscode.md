---
title: VS Code agent worktrees with Docker Compose
description: VS Code's docs say agent worktrees still share ports and databases. Give each Copilot agent worktree its own Docker Compose stack with worktree-compose.
nav: VS Code
order: 8
updated: 2026-12-19
---
To give each VS Code agent worktree its own Docker Compose stack, add the [worktree-compose](/) MCP server so the agent runs `wtc_start` in its worktree, or run `wtc start` in the worktree's terminal yourself; either way the stack gets its own host ports, containers and volumes.

```bash
npm install -g worktree-compose
code --add-mcp '{"name":"wtc","type":"stdio","command":"wtc","args":["mcp"]}'
# in the worktree the agent works in:
wtc start --wait
```

## How VS Code creates agent worktrees

In the Agents window, choose **New Worktree** and a base branch when you start a session; VS Code Insiders also offers it from the chat view, as an experimental feature. The [worktrees docs](https://code.visualstudio.com/docs/agents/run/worktrees) describe what you get:

- the worktree starts from committed files on the base branch; uncommitted and untracked files are not copied;
- gitignored files, such as dependencies and local configuration, are absent unless you configure which ones to copy;
- Dev Container sessions don't offer **New Worktree**;
- **Chat: Open Worktree Cleanup** removes worktree folders and deletes their ignored files.

The page describes no setup hook, and it is direct about the limit: "Worktrees can still share ports, databases, and other external resources." The [parallel agents guide](https://code.visualstudio.com/docs/agents/guides/parallel-agent-tasks) suggests running port-binding integration tests one at a time or configuring separate ports.

## Separate ports, per worktree

Configuring separate ports by hand means editing `.env` in every worktree, picking free numbers and changing `localhost:5432` in `DATABASE_URL`. `wtc start` does it for you:

- picks free host ports for every published port and keeps them across restarts: in worktree 1, Postgres on 5432 gets 25433 and a web service on 3000 gets 23001;
- runs the stack as its own Compose project, so containers, networks and volumes are separate;
- remaps hardcoded host ports and `container_name` at runtime, leaving the compose file as it is (Docker Compose 2.24.4 or newer);
- copies `.env` and other untracked files the stack reads from the main checkout, and points `localhost:<port>` values at the worktree's ports.

So the missing `.env` in a new worktree is handled too. For other gitignored files the app needs, a `.worktreeinclude` at the repository root lists them, and wtc copies matching files from the main checkout where the worktree has none.

With every agent on its own stack, integration tests no longer need to wait for each other. See [parallel AI coding agents](/guides/parallel-ai-coding-agents).

## Install the MCP server

`code --add-mcp` adds a server to your VS Code user profile, per the [MCP configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration):

```bash
code --add-mcp '{"name":"wtc","type":"stdio","command":"wtc","args":["mcp"]}'
```

The same reference also reads a workspace-root `.mcp.json` in the portable format, which you can commit for your team:

```json
{
  "mcpServers": {
    "wtc": { "command": "wtc", "args": ["mcp"] }
  }
}
```

Without a global install, use `"command": "npx"` and `"args": ["-y", "worktree-compose", "mcp"]`. Use the full package name: an unrelated npm package is named `wtc`. The [MCP docs](/docs/mcp) also have a one-click install link for VS Code.

## What the agent does

Started inside a worktree, the server's tools act on that worktree's stack:

1. `wtc_start` brings it up and returns when it is healthy, with its ports.
2. `wtc_list` gives the URL and per-service state.
3. `wtc_exec` runs tests or migrations in a container.
4. `wtc_logs` shows why a service failed.
5. `wtc_down` removes the stack and its volumes.

`wtc_exec`, `wtc_stop`, `wtc_restart`, `wtc_down`, `wtc_clean`, `wtc_promote` and `wtc_prune` are annotated as destructive, so a client can ask before running them.

## Before Worktree Cleanup

Worktree Cleanup removes the folder, not the containers. Run `wtc down` in a worktree you are done with, or afterwards run `wtc prune` from the main checkout: it tears down the stacks of worktrees that no longer exist, which `wtc list` marks as `(removed)`. Don't use `wtc clean` for one worktree; it removes every worktree's stack and deletes their volumes.

## FAQ

### Do VS Code agent worktrees share ports and databases?

Yes, by VS Code's own docs. Each worktree isolates files, but the stacks they start come from one compose file, so they publish the same ports and use the same database unless each runs as its own Compose project with its own ports.

### Can I use worktree-compose with a Dev Container session?

VS Code doesn't offer **New Worktree** in Dev Container sessions. Create the worktrees on the host and run `wtc start` there.

### Where do I run wtc start if the agent doesn't?

In a terminal opened in the worktree's folder. Run from the main checkout, `wtc start` starts every worktree, which is fine when that is what you want.
