---
title: GitHub Copilot CLI in git worktrees with Docker Compose
description: Run Copilot CLI sessions in parallel git worktrees without port or database clashes. A sessionStart hook gives each worktree its own Docker Compose stack.
nav: Copilot CLI
order: 6
updated: 2026-12-19
---
To give each GitHub Copilot CLI session in a git worktree its own Docker Compose stack, run [worktree-compose](/) (`wtc start`) in the worktree, either by hand, from a `sessionStart` hook guarded to run only in a linked worktree, or by letting Copilot call the `wtc_start` MCP tool.

```bash
npm install -g worktree-compose
copilot mcp add wtc -- wtc mcp
git worktree add -b fix-billing ../myapp-fix-billing
cd ../myapp-fix-billing
wtc start --wait     # its own ports, containers and volumes
copilot
```

## Copilot CLI and worktrees

Copilot CLI runs in whatever directory you start it in. Its [multiple sessions docs](https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/work-with-multiple-sessions) cover resuming and naming sessions and don't describe a worktree flag, so you create the worktree with `git worktree add` and start `copilot` inside it. The Copilot app goes further: its [Workspace dropdown](https://docs.github.com/en/copilot/how-tos/github-copilot-app/agent-sessions) offers **New worktree** so you can "run sessions in separate worktrees". Neither page covers ports, `.env` files or databases.

That gap is where parallel sessions collide. Two worktrees run the same compose file, so the second `docker compose up` fails with `port is already allocated`, or both sessions end up on one Postgres. See [port is already allocated](/guides/port-is-already-allocated) and [one database per worktree](/guides/database-per-git-worktree).

## What wtc start does

- picks free host ports for every published port and keeps them across restarts: in worktree 1, Postgres on 5432 gets 25433 and a web service on 3000 gets 23001;
- runs the stack as its own Compose project, so containers, networks and volumes are separate;
- remaps hardcoded host ports and `container_name` at runtime, without editing the compose file (Docker Compose 2.24.4 or newer);
- copies `.env` and other untracked files the stack reads from the main checkout, and points `localhost:<port>` values at the worktree's ports.

## Start it from a sessionStart hook

Copilot CLI reads hooks from `.github/hooks/*.json` in the repository and `~/.copilot/hooks/*.json` for your user, per the [hooks reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-hooks-reference). There is no worktree event, but `sessionStart` fires when a session starts, and its JSON input includes `cwd`. The hook must skip the main checkout: run there, `wtc start` would start every worktree.

```bash
#!/usr/bin/env bash
# scripts/wtc-start.sh: start this worktree's stack, never from the main checkout
dir=$(jq -r '.cwd // empty' 2>/dev/null)
cd "${dir:-.}" || exit 0
cd "$(git rev-parse --show-toplevel)" || exit 0
[ "$(git rev-parse --git-dir)" = "$(git rev-parse --git-common-dir)" ] && exit 0
npx worktree-compose start --wait >&2
```

```json
{
  "version": 1,
  "hooks": {
    "sessionStart": [
      {
        "type": "command",
        "bash": "bash scripts/wtc-start.sh",
        "timeoutSec": 600
      }
    ]
  }
}
```

Save the JSON as `.github/hooks/wtc.json`. Command hooks time out after 30 seconds by default, which is too short for building images, hence `timeoutSec`. For `sessionStart`, Copilot only consumes an `additionalContext` field from the output, so the script sends wtc's output to stderr; the agent finds the ports with `wtc list` or the `wtc_list` tool.

## Add the MCP server

`copilot mcp add` writes to `~/.copilot/mcp-config.json`, per the [MCP docs](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers):

```bash
copilot mcp add wtc -- wtc mcp
```

Or edit the file yourself:

```json
{
  "mcpServers": {
    "wtc": {
      "type": "local",
      "command": "wtc",
      "args": ["mcp"],
      "tools": ["*"]
    }
  }
}
```

The same docs also accept a project `.mcp.json` or `.github/mcp.json`. Without a global install, use `"command": "npx"` with `"args": ["-y", "worktree-compose", "mcp"]`. Use the full package name: an unrelated npm package is named `wtc`.

## What the agent does

Started inside a worktree, the server's tools act on that worktree's stack:

1. `wtc_start` brings it up and returns when it is healthy, with its ports.
2. `wtc_list` gives the URL and per-service state.
3. `wtc_exec` runs tests or migrations in a container.
4. `wtc_logs` shows why a service failed.
5. `wtc_down` removes the stack and its volumes.

## When you're done with a worktree

```bash
wtc down                              # inside the worktree: this stack and its volumes
git worktree remove ../myapp-fix-billing
```

Removed the worktree first? `wtc prune` from the main checkout tears down stacks whose worktree is gone. Avoid `wtc clean` for a single worktree: it removes every worktree's stack and data.

## FAQ

### Does Copilot CLI have a --worktree flag?

Its docs don't describe one. Create the worktree with `git worktree add` and run `copilot` inside it, or use **New worktree** in the Copilot app.

### Why use a sessionStart hook instead of starting the stack by hand?

It saves a step in every new worktree. The guard keeps it from running in the main checkout, and the stack keeps its ports, so a second session in the same worktree finds it as it was.

### Can I tear the stack down in a sessionEnd hook?

You can, but `wtc down` deletes the stack's volumes, so the database would be rebuilt every session. Use `wtc stop` to keep the data, or run `wtc down` yourself when the branch is done.
