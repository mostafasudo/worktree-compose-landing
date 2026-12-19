---
title: Cursor worktrees with Docker Compose, a stack per agent
description: Cursor gives each agent its own git worktree but every worktree shares your Docker ports and database. Add one line to .cursor/worktrees.json to fix it.
nav: Cursor
order: 2
updated: 2026-12-19
---
To give each Cursor worktree its own Docker Compose stack, add `npx worktree-compose start --wait` to the `setup-worktree-unix` commands in `.cursor/worktrees.json`, and [worktree-compose](/) brings up a separate stack with its own ports, containers and volumes every time Cursor creates a worktree for an agent.

```json
{
  "setup-worktree-unix": [
    "npx worktree-compose start --wait"
  ]
}
```

Commit that file as `.cursor/worktrees.json` at the project root. With a global install (`npm install -g worktree-compose`) the command can be `wtc start --wait`.

## How Cursor creates worktrees

In the Agents Window, an agent can run in its own git worktree, and in the editor the `/worktree`, `/best-of-n`, `/apply-worktree` and `/delete-worktree` commands manage them. Cursor's [worktrees docs](https://cursor.com/docs/configuration/worktrees) describe the setup file: Cursor looks for `.cursor/worktrees.json` in the worktree first, then in the project root. (That page currently redirects to docs.grok.com; the file and key names are unchanged.)

The file takes three keys:

| Key | Runs on |
|---|---|
| `setup-worktree-unix` | macOS and Linux, overriding `setup-worktree` |
| `setup-worktree-windows` | Windows, overriding `setup-worktree` |
| `setup-worktree` | fallback for every platform |

Each key holds an array of shell commands or the path of a script. The commands run inside the new worktree, and `ROOT_WORKTREE_PATH` points at the main checkout; the docs' own example copies `.env` from it. Nothing on the page covers ports or Docker.

## Why agents collide without it

A worktree gives each agent its own files. Docker does not know about that. The second agent that runs `docker compose up` gets `Bind for 0.0.0.0:5432 failed: port is already allocated`, or a `container_name` conflict, or, if it reuses the first stack, runs its migrations against the same Postgres as every other agent. A best-of-n run with four agents makes this worse, not better. See [port is already allocated](/guides/port-is-already-allocated) and [parallel AI coding agents](/guides/parallel-ai-coding-agents).

## What the setup line does

`wtc start` in the new worktree:

- picks free host ports for every published port and keeps them across restarts: in worktree 1, Postgres on 5432 gets 25433 and a web service on 3000 gets 23001;
- runs the stack as its own Compose project, so containers, networks and volumes are separate;
- remaps hardcoded ports and `container_name` at runtime, without editing your compose file (Docker Compose 2.24.4 or newer);
- copies `.env` and other untracked files the stack reads from the main checkout, and points `localhost:<port>` values at the worktree's ports.

So the usual `cp $ROOT_WORKTREE_PATH/.env .env` line is not needed for the stack. Keep your other setup steps, such as `npm ci` or migrations, in the same array:

```json
{
  "setup-worktree-unix": [
    "npm ci",
    "npx worktree-compose start --wait",
    "npx worktree-compose exec web npm run db:migrate"
  ]
}
```

`wtc exec` runs the command in that worktree's `web` container. Replace `web` with your service name.

## Let the agent manage its stack over MCP

The setup line starts the stack once. To let the agent restart it, read logs and run tests inside it, add the MCP server to `.cursor/mcp.json` (the project file; `~/.cursor/mcp.json` makes it global):

```json
{
  "mcpServers": {
    "wtc": { "command": "wtc", "args": ["mcp"] }
  }
}
```

Without a global install, use `"command": "npx", "args": ["-y", "worktree-compose", "mcp"]`. Use the full package name: an unrelated npm package is named `wtc`.

Or [add it to Cursor in one click](cursor://anysphere.cursor-deeplink/mcp/install?name=wtc&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIndvcmt0cmVlLWNvbXBvc2UiLCJtY3AiXX0%3D): the link opens Cursor and asks you to install that `npx` server.

## What the agent does

Started inside a worktree, the server's tools act on that worktree's stack:

1. `wtc_start` brings it up and returns when it is healthy, with its ports.
2. `wtc_list` gives the URL and the state of each service.
3. `wtc_exec` runs tests or a migration in a container.
4. `wtc_logs` shows why a service failed.
5. `wtc_down` removes the stack and its volumes.

## Cleaning up after Cursor

Cursor has no teardown key in `worktrees.json`. Its cleanup, set by `cursor.worktreeCleanupIntervalHours` and `cursor.worktreeMaxCount` (25 worktrees by default, machine-wide), removes old worktrees, and the docs warn it does not check git status. The stacks of removed worktrees keep running. `wtc list` marks them `(removed)`, and [`wtc prune`](/docs/prune) from the main checkout tears them down. For one worktree you still have, run `wtc down` inside it.

## FAQ

### Does Cursor isolate Docker ports per worktree?

No. Cursor isolates the files each agent edits. Ports, containers and databases come from your compose file, which is the same in every worktree until each runs as its own Compose project with its own ports.

### Why isn't my worktrees.json setup running?

Check that the file is at `.cursor/worktrees.json` in the project root or the worktree, and on macOS or Linux that `setup-worktree-unix` or `setup-worktree` holds the commands. Running `npx worktree-compose doctor` in the worktree checks the Docker side.

### Do I need a different compose file for Cursor agents?

No. worktree-compose reads the compose file you have and never writes a file git tracks.
