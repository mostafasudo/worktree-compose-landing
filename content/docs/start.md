---
title: "wtc start: start a worktree's Docker Compose stack"
description: wtc start gives a git worktree its own Docker Compose stack with its own host ports, copies the untracked files it needs and runs compose up.
nav: wtc start
order: 1
updated: 2026-12-19
---
`wtc start` brings up an isolated Docker Compose stack for a git worktree, with its own host ports, containers, networks and volumes, using [worktree-compose](/) and the compose file you already have.

```text
wtc start [worktrees...] [--all] [--wait] [--wait-timeout <seconds>]
          [--service <name>]... [--all-services] [--seed | --no-seed]
          [--env <name>] [--workspace <name>]... [--no-build]
```

## Examples

```bash
wtc start --wait                 # this worktree's stack, return when it is healthy
wtc start 1 fix-billing          # by index or branch
wtc start --all                  # every worktree, from anywhere
wtc start --service web          # only web and what it depends on
wtc start --env .env.development --workspace server   # monorepo env files
```

Without a global install, run `npx worktree-compose start --wait`.

## What it does

For each selected worktree, `wtc start`:

1. copies the untracked files the stack needs from the main checkout (env files, bind-mounted certificates, `secrets:` and `configs:` files);
2. settles and records its host ports in `.git/wtc/state.json`;
3. brings its env files up to date, including `COMPOSE_PROJECT_NAME` and every port variable;
4. runs `compose -p <project> up -d --build`.

It stops at the first failure, naming the services that failed with their last log lines. On success it prints `wtc list`. A worktree whose directory is missing is refused (see [wtc prune](/docs/prune)). The main checkout's own stack is not managed by `wtc`: run `docker compose` there as usual.

Hardcoded host ports, a fixed `container_name` and a pinned subnet are remapped at runtime through a compose override in `.git/wtc/compose/`, which needs Docker Compose 2.24.4 or newer. Your compose file stays as it is.

## Which worktrees it starts

Inside a worktree, `wtc start` starts that worktree. From the main checkout, it starts every worktree. `--all` means every worktree from anywhere. To pick worktrees, give an index (`2`), a branch (`fix-billing`), a directory name, a path, or `.` for the current one.

## Ports

A new port starts at `20000 + default port + worktree index × portStride` (stride defaults to 1) and moves up when it is taken. With the docs' example stack, worktree 1 gets `POSTGRES_PORT=25435` for a main port of 5434, `BACKEND_PORT=28001` for 8000 and `FRONTEND_PORT=25174` for 5173. A stack keeps its ports across restarts. A port moves only when the stack was not running and something else took it, and `wtc start` says so.

## Flags

| Flag | What it does |
|------|--------------|
| `--all` | Every worktree, even when run from inside one |
| `--wait` | Return once every service is running and healthy (or finished with exit code 0). Fail with the services that are not, and their last log lines |
| `--wait-timeout <seconds>` | How long `--wait` waits (default 300; implies `--wait`) |
| `--service <name>` | Bring up only this service and what it depends on; repeatable; remembered for the worktree |
| `--all-services` | Bring up every service again, forgetting `--service` |
| `--seed` / `--no-seed` | Copy the main checkout stack's volumes into a stack that has none yet, or don't, whatever `seedVolumes` says |
| `--env <name>` | Env filename to copy and inject for this run (default: `envFile`, else `.env`) |
| `--workspace <name>` | Workspace to also inject env into; repeatable |
| `--no-build` | Run `compose up -d` without `--build` |

## Related commands

- [wtc list](/docs/list): see every stack with its status, URL and ports
- [wtc restart](/docs/restart): apply changes to the compose file, a Dockerfile or env values
- [wtc stop](/docs/stop): stop the containers and keep the data
- [wtc down](/docs/down): remove this worktree's stack and its volumes
- [wtc doctor](/docs/doctor): find what would break isolation before you start

## FAQ

### Does wtc start change my docker-compose.yml?

No. It never writes a file your branch tracks. Hardcoded ports, `container_name` and pinned subnets are remapped through an override it generates in `.git/wtc/compose/`, outside your working tree.

### Why did wtc start start every worktree?

You ran it from the main checkout, where `wtc start` with no selector acts on every worktree. Run it inside the worktree, or name one: `wtc start 1` or `wtc start feature-auth`.

### What happens with --wait when a service fails?

`wtc start --wait` fails and names the services that are unhealthy or exited with an error, with their last log lines. It also fails when the timeout (300 seconds by default) runs out.
