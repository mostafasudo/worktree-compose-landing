---
title: Conductor workspaces with Docker Compose, a stack each
description: Conductor workspaces share one Docker stack unless you go nonconcurrent. Use the setup and archive scripts to give every workspace its own Docker Compose stack.
nav: Conductor
order: 4
updated: 2026-12-19
---
To give each Conductor workspace its own Docker Compose stack, set the repository's setup script to `npx worktree-compose start --wait` and its archive script to `npx worktree-compose down`, and [worktree-compose](/) starts a separate stack with its own ports, containers and volumes for every workspace and removes it when the workspace is archived.

```bash
# Setup script
npx worktree-compose start --wait

# Archive script
npx worktree-compose down
```

## How Conductor runs scripts

Conductor's [scripts reference](https://www.conductor.build/docs/reference/scripts) has three kinds:

- **Setup script**: runs after Conductor creates a workspace and git has checked out the tracked files.
- **Actions**: long-running commands behind the Run button, such as a dev server.
- **Archive script**: runs before Conductor archives a workspace, to clean up resources outside the workspace directory.

All three run from the workspace directory. You set them in the app: Settings, pick the repository, then the Scripts tab (actions and run mode are on the Actions tab). They are saved in each person's Conductor, not in the repository, so the docs suggest committing the logic as a script and making each setting a one-line call. The older `conductor.json` is only read once, during an import, per the [conductor.json reference](https://conductor.build/docs/reference/conductor-json).

## The problem it solves

Conductor's run mode is Concurrent by default. The docs recommend Nonconcurrent, which stops other workspaces' actions when you start one, for projects that depend on "one fixed port, one local database, one Docker stack". That avoids `port is already allocated` by running one workspace at a time.

worktree-compose is the other way out: give every workspace its own stack, and keep Concurrent. Conductor [creates a git worktree](https://conductor.build/docs/concepts/git-worktrees) for each workspace, usually under `~/conductor/workspaces/<repo name>/`, so `wtc start` there:

- picks free host ports for every published port and keeps them across restarts: in worktree 1, a web service on 3000 gets 23001 and Postgres on 5432 gets 25433;
- runs the stack as its own Compose project, so containers, networks and volumes are separate;
- remaps hardcoded host ports and `container_name` at runtime, without editing the compose file (Docker Compose 2.24.4 or newer);
- copies `.env` and other untracked files the stack reads from the main checkout, and points `localhost:<port>` values at the workspace's ports.

## CONDUCTOR_PORT and wtc ports

Conductor gives each local workspace ten ports, `CONDUCTOR_PORT` to `CONDUCTOR_PORT+9`, for commands like `pnpm dev --port $CONDUCTOR_PORT`. worktree-compose does not read `CONDUCTOR_PORT`. It allocates its own host ports from `20000 + default port + worktree index` and moves up when one is taken, so the stack's ports are not in Conductor's range. Use `npx worktree-compose list` in the workspace to see them, or read them from the `.env` wtc writes there.

A dev server on the host can keep using `CONDUCTOR_PORT` while it talks to the workspace's containers: wtc rewrites `localhost:5432` in `DATABASE_URL` to the workspace's own port.

## A shared setup script

Since settings are per person, commit the script and point the setting at it:

```bash
#!/usr/bin/env bash
# script/conductor-setup.sh
set -e
pnpm install
npx worktree-compose start --wait
npx worktree-compose exec web pnpm db:migrate
```

Setup script setting: `./script/conductor-setup.sh`. The usual `cp "$CONDUCTOR_ROOT_PATH/.env" .env` line is not needed for the stack, because wtc copies the env file itself. Conductor's Files to copy patterns live in a committed `.worktreeinclude`, and wtc reads that same file on every start.

## Why archive runs down, never clean

`wtc down` inside a workspace removes that workspace's stack: containers, networks and volumes. `wtc clean` tears down every worktree's stack and deletes all their volumes, which would wipe every other running workspace. Use `down` in the archive script. If a workspace disappears without its archive script, `npx worktree-compose prune` from the main checkout tears down stacks whose worktree is gone.

## Let the agent manage its stack

Add the MCP server to the agent Conductor runs, for example for Claude Code:

```bash
npm install -g worktree-compose
claude mcp add --scope user wtc -- wtc mcp
```

Started inside a workspace, the tools act on that workspace's stack:

1. `wtc_start` brings it up and returns when it is healthy, with its ports.
2. `wtc_list` gives the URL and per-service state.
3. `wtc_exec` runs tests or migrations in a container.
4. `wtc_logs` shows why a service failed.
5. `wtc_down` removes the stack and its volumes.

See [Claude Code](/agents/claude-code) and [Codex](/agents/codex) for other setups.

## FAQ

### Should I use Nonconcurrent run mode with Docker Compose?

Only if every workspace has to share one stack. With a stack per workspace, Concurrent works, and you can compare two branches running side by side.

### Can wtc use CONDUCTOR_PORT for the stack?

Not directly. wtc picks host ports with its own formula and records them per worktree. Your dev server can still use `CONDUCTOR_PORT`.

### Does archiving delete the workspace's database?

With `npx worktree-compose down` as the archive script, yes: it removes the stack's volumes. Add `--keep-volumes` to keep the named volumes.
