---
title: Codex worktrees with Docker Compose, one stack per chat
description: Codex makes a git worktree per chat, but they share your Docker ports and database. Start a Compose stack per worktree from the local setup script.
nav: Codex
order: 3
updated: 2026-12-19
---
To give each Codex worktree its own Docker Compose stack, put `npx worktree-compose start --wait` in your local environment's setup script, which Codex runs when it creates a worktree for a new chat, and [worktree-compose](/) brings up a stack with its own ports, containers and volumes there.

```bash
# Setup script of the local environment (Codex app settings)
cd "$(git rev-parse --show-toplevel)" || exit 0
[ "$(git rev-parse --git-dir)" = "$(git rev-parse --git-common-dir)" ] && exit 0
npx worktree-compose start --wait
```

The guard skips the main checkout, where `wtc start` would start every worktree. Then give the agent the MCP server:

```bash
npm install -g worktree-compose
codex mcp add wtc -- wtc mcp
```

## How Codex handles worktrees

The Codex app keeps managed worktrees in `$CODEX_HOME/worktrees` by default (Settings > Worktrees > Worktree root). They start in a detached HEAD, and Codex keeps the 15 most recent by default. See the [git worktrees docs](https://learn.chatgpt.com/docs/environments/git-worktrees).

A `.worktreeinclude` file at the repository root lists ignored files, such as `.env` or `config/secrets.json`, to copy into new managed worktrees. Codex skips symlinks and doesn't overwrite existing files, and this applies only to worktrees the desktop app manages, not ones you create with git yourself.

[Local environments](https://learn.chatgpt.com/docs/environments/local-environment) are the hook point. Their configuration lives in a `.codex` folder at the project root, which you can commit. The docs say setup scripts "run automatically when Codex creates a new worktree at the start of a new chat". You can set separate scripts for macOS, Windows and Linux, and add Actions, buttons in the top bar that run a command in the integrated terminal.

None of these pages mention ports, Docker or databases. So two chats that each run `docker compose up` collide on host ports (`port is already allocated`) or share one Postgres. See [port is already allocated](/guides/port-is-already-allocated) and [one database per worktree](/guides/database-per-git-worktree).

## What the setup script does

`wtc start` in the new worktree:

- picks free host ports and keeps them across restarts: in worktree 1, a web service on 3000 gets 23001 and Postgres on 5432 gets 25433;
- runs the stack as its own Compose project, so containers, networks and volumes are separate;
- remaps hardcoded ports and `container_name` at runtime, leaving your compose file as it is (Docker Compose 2.24.4 or newer);
- copies `.env` and other untracked files the stack reads from the main checkout, and points `localhost:<port>` values at the worktree's ports.

worktree-compose also reads `.worktreeinclude`: on every start it copies the untracked files that match from the main checkout where the worktree has none. One file covers both tools.

Add your other steps after it, for example a migration in the worktree's own database:

```bash
npx worktree-compose exec web bin/rails db:migrate
```

Useful Actions for the top bar: `npx worktree-compose list` to see the worktree's URL and ports, and `npx worktree-compose logs -f` to follow its logs.

## Add the MCP server

The ChatGPT desktop app, the Codex CLI and the IDE extension share one MCP configuration, per the [Codex MCP docs](https://learn.chatgpt.com/docs/extend/mcp). `codex mcp add` writes it, or edit `~/.codex/config.toml` by hand:

```toml
[mcp_servers.wtc]
command = "wtc"
args = ["mcp"]
```

Without a global install, use `command = "npx"` and `args = ["-y", "worktree-compose", "mcp"]`. Use the full package name: an unrelated npm package is named `wtc`.

## What the agent does

Started inside a worktree, the server's tools act on that worktree's stack:

1. `wtc_start` brings it up and returns when it is healthy, with its ports.
2. `wtc_list` gives the URL and per-service state.
3. `wtc_exec` runs tests or migrations in a container.
4. `wtc_logs` shows why a service failed.
5. `wtc_down` removes the stack and its volumes.

With MCP alone, no setup script, the agent can start its own stack when the task needs one.

## When Codex deletes old worktrees

Codex deletes managed worktrees beyond its limit. Their stacks keep running: `wtc list` shows them as `(removed)` and [`wtc prune`](/docs/prune) tears them down. Since Codex worktrees are detached, select one by its index from `wtc list`, for example `wtc down 2`, or run `wtc down` inside it.

## FAQ

### Does the Codex setup script run in every worktree?

The docs describe it running when Codex creates a new worktree at the start of a new chat. For a worktree you make yourself with `git worktree add`, run `wtc start` in it, or let the agent call `wtc_start`.

### Do I need .worktreeinclude if wtc copies .env?

Not for the stack: `wtc start` copies the env file and the untracked files your compose file mounts. Keep `.worktreeinclude` for files the app needs outside Docker, which both Codex and wtc read.

### Can the Codex CLI use the same MCP server?

Yes. The CLI, the IDE extension and the desktop app read the same configuration, so `codex mcp add wtc -- wtc mcp` covers all three.
