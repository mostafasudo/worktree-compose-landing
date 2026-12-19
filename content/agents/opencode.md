---
title: OpenCode in git worktrees with Docker Compose
description: OpenCode's docs have no worktree feature, but git worktrees work fine with it. Give each OpenCode worktree its own Docker Compose stack, ports and database.
nav: OpenCode
order: 7
updated: 2026-12-19
---
To give each OpenCode session in a git worktree its own Docker Compose stack, create the worktree with git, run `wtc start` from [worktree-compose](/) inside it, then start `opencode` there; with the MCP server added, the agent can also start, inspect and stop the stack itself.

```bash
npm install -g worktree-compose
opencode mcp add wtc -- wtc mcp
git worktree add -b feature-auth ../myapp-feature-auth
cd ../myapp-feature-auth
wtc start --wait     # its own ports, containers and volumes
opencode
```

## Does OpenCode support git worktrees?

Not as a built-in feature, as far as its docs go. The [OpenCode docs](https://opencode.ai/docs) cover agents, models, skills, commands, plugins, MCP servers and permissions, and none of the pages in that list is about worktrees. Community plugins add worktree commands; this page doesn't cover them.

OpenCode works in any directory you start it in, so plain git worktrees are enough: one worktree per task, one `opencode` session in each. The files are isolated. Docker is not: every worktree runs the same compose file, so the second `docker compose up` fails with `Bind for 0.0.0.0:5432 failed: port is already allocated`, or the sessions share one database and run each other's migrations. See [port is already allocated](/guides/port-is-already-allocated) and [one database per worktree](/guides/database-per-git-worktree).

## The loop for each task

```bash
# 1. a worktree for the task
git worktree add -b fix-billing ../myapp-fix-billing
cd ../myapp-fix-billing

# 2. its own stack
wtc start --wait
wtc list             # URL and ports of every stack

# 3. the agent
opencode

# 4. when the branch is merged
wtc down             # this stack and its volumes only
cd ../myapp
git worktree remove ../myapp-fix-billing
```

`wtc start` in the worktree:

- picks free host ports for every published port and keeps them across restarts: in worktree 1, Postgres on 5432 gets 25433 and a web service on 3000 gets 23001;
- runs the stack as its own Compose project, so containers, networks and volumes are separate;
- remaps hardcoded host ports and `container_name` at runtime, leaving your compose file as it is (Docker Compose 2.24.4 or newer);
- copies `.env` and other untracked files the stack reads from the main checkout, and points `localhost:<port>` values at the worktree's ports.

Run from the main checkout instead, `wtc start` starts every worktree at once. To pull a finished branch's changes into your current checkout, `wtc promote fix-billing`.

## Add the MCP server

The current [MCP servers docs](https://opencode.ai/docs/mcp-servers) add a local server from the terminal:

```bash
opencode mcp add wtc -- wtc mcp
```

Without a global install, use `opencode mcp add wtc -- npx -y worktree-compose mcp`. Use the full package name: an unrelated npm package is named `wtc`.

The config file format differs between OpenCode versions, and OpenCode V1 has its [own MCP page](https://opencode.ai/v1/docs/mcp-servers) with the `mcp` section to edit. If you configure it by hand, the command is `wtc` with the argument `mcp`.

## What the agent does

Started inside a worktree, the server's tools act on that worktree's stack:

1. `wtc_start` brings it up and returns when it is healthy, with its ports.
2. `wtc_list` gives the URL and per-service state.
3. `wtc_exec` runs tests or migrations in a container, for example `["npm", "test"]` in the `web` service.
4. `wtc_logs` shows why a service failed.
5. `wtc_down` removes the stack and its volumes.

The agent skill teaches this loop and the rules around it. Install it with `wtc skill --install`, or `wtc skill --dir <path>` to put it where your OpenCode setup reads skills.

## Cleaning up

`wtc down` inside a worktree removes only that stack. `wtc clean` tears down every worktree's stack and deletes all their volumes, then removes worktrees that hold no work. If you deleted worktrees before their stacks, `wtc prune` tears down the stacks whose worktree is gone, and `wtc list` marks those as `(removed)` until then.

## FAQ

### Does OpenCode have a --worktree flag?

Its docs don't describe one. Create worktrees with `git worktree add` and start `opencode` inside each.

### Can two OpenCode sessions share one Docker stack?

They can if they only read code, but anything that migrates, seeds or runs integration tests needs its own database. One stack per worktree avoids the collisions.

### Does wtc need changes to my compose file?

No. It reads the compose file as it is and never writes a file git tracks. `wtc doctor` lists settings that would break isolation.
