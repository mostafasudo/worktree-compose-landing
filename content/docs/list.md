---
title: "wtc list: show every worktree stack, its URL and ports"
description: wtc list shows every git worktree with its stack's status, health, URL and host ports, plus main's default ports. --json gives per-service detail.
nav: wtc list
order: 5
updated: 2026-12-19
---
`wtc list` shows every git worktree with its stack's index, branch, status, URL and host ports, plus a row for the main checkout's default ports, so you can see at a glance what [worktree-compose](/) is running.

```text
wtc list [worktrees...] [--json]        # alias: wtc ls
```

## Examples

```bash
wtc list                 # every worktree
wtc ls                   # the same
wtc list .               # only the current worktree
wtc list fix-billing 3   # the ones named
wtc list --json          # an array of rows for scripts and agents
```

Without a global install, run `npx worktree-compose list`.

## Example output

| Index | Branch | Status | URL | Ports |
|---|---|---|---|---|
| - | main | - | - | postgres:5434 backend:8000 frontend:5173 |
| 1 | feature-auth | up | http://localhost:25174 | POSTGRES_PORT=25435 BACKEND_PORT=28001 FRONTEND_PORT=25174 |
| 2 | fix-billing | exited | http://localhost:25175 | POSTGRES_PORT=25436 BACKEND_PORT=28002 FRONTEND_PORT=25175 |
| 3 | spike-cache (removed) | up | - | POSTGRES_PORT=25437 BACKEND_PORT=28003 FRONTEND_PORT=25176 |

A hardcoded port that `wtc` remaps shows as `<service>:<default port>`, for example `web:8080=28081`.

## Status values

- `up`: the stack runs. When a service is still starting or unhealthy, it says so and names the services.
- `partial`: some containers run, shown as running/total, such as `partial 2/3`.
- `exited`: containers stopped, as after `wtc stop`.
- `down`: no containers.
- `?`: no reachable engine.

A one-shot service that finished with exit code 0 (a migration) does not make a stack `partial`. One-off `docker compose run` containers are not counted. A worktree on a detached HEAD is shown by its directory. A deleted worktree whose record remains shows as `(removed)`; worktrees git still lists but `wtc` can't start show as `(locked, missing on disk)` or `(now the main checkout)`.

`wtc list` is read-only: it never writes the registry. For a worktree that has never started, it shows the ports its first start will try.

## Flags

| Flag | What it does |
|------|--------------|
| `--json` | Print an array of rows to stdout; warnings go to stderr |

## JSON fields

| Field | Meaning |
|-------|---------|
| `index`, `branch`, `path`, `project` | The worktree and its compose project |
| `status`, `running`, `total` | As above |
| `health` | `healthy`, `starting`, `unhealthy`, or `null` when nothing runs |
| `url` | The app's URL; `https` when the service evidently speaks TLS on that port |
| `ports` | Host ports by variable, or by `<service>:<default port>` for a hardcoded one |
| `services` | Every service: `name`, `state`, `health`, `exitCode`, and `ports` (`host`, `container`, `url`) |
| `detached`, `orphan`, `unavailable` | Detached HEAD; removed worktree; `"missing"`, `"main"`, or `null` |

The MCP tool `wtc_list` returns the same JSON array as its first content item. It is read-only.

## Related commands

- [wtc start](/docs/start): start the stacks listed as `down`
- [wtc logs](/docs/logs): see why a service is unhealthy
- [wtc prune](/docs/prune): tear down stacks shown as `(removed)`
- [wtc doctor](/docs/doctor): a full check of ports, isolation and orphans

## FAQ

### How does wtc list pick the URL?

It uses the first service whose name contains `frontend`, `web`, `app` or `ui`; else the first port from the config's `ports`; else the last port that is not a database's or a broker's.

### What does (removed) mean in wtc list?

The worktree was deleted, with `git worktree remove` or `rm -rf`, but its stack or record remains. Its index stays reserved until `wtc prune` tears the stack down and forgets it.

### How do I get the compose project name of a worktree?

Run `wtc list --json` and read the `project` field. You can pass it as `docker compose -p <project>` for `ps`, `logs` and `exec`.
