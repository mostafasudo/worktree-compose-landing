---
title: "wtc compose: run any compose command on a worktree"
description: wtc compose runs any Docker Compose command on a git worktree's stack with its project name, compose files and ports, from any directory, like run or ps.
nav: wtc compose
order: 8
updated: 2026-12-19
---
`wtc compose` runs any Docker Compose command on one worktree's stack, with that stack's project name, compose files and ports, so [worktree-compose](/) points plain compose commands at the right worktree from any directory.

```text
wtc compose [-w <worktree>] <compose arguments...>
```

## Examples

```bash
wtc compose ps                           # this worktree's containers
wtc compose run --rm web bin/setup       # a one-off container in its stack
wtc compose -w fix-billing ps            # another worktree's stack
```

Without a global install, run `npx worktree-compose compose ps`.

## What it does

`wtc compose` passes its arguments to compose and adds what the worktree's stack needs: `-p <project>`, the compose files (including the runtime remapping's override in `.git/wtc/compose/`), and the allocated ports in compose's environment. Its exit code is the compose command's own.

Inside a worktree it acts on that worktree's stack; `-w` names another one, by index, branch, directory name, path, or `.`. From the main checkout, `wtc compose` asks for `-w`.

## When you need it

With the default `.env`, `wtc` writes `COMPOSE_PROJECT_NAME` (and `COMPOSE_FILE` when it remaps hardcoded settings) into the worktree's root `.env`. A plain `docker compose ps`, `logs` or `exec` run inside the worktree then reaches the same stack on the same ports.

Use `wtc compose` when that is not the case:

- **The branch tracks `.env`.** `wtc` leaves a tracked env file as it is and writes its values to `.env.local`, which compose does not read, so plain `docker compose` misses the stack.
- **A custom `envFile`** such as `.env.development`. Compose only reads a file named `.env` on its own.
- **A subdirectory of the worktree.** From there, compose finds the compose file itself and ignores `COMPOSE_FILE` in `.env`, so a plain `docker compose up` would publish the hardcoded ports.
- **Another worktree or the main checkout**, where `-w` picks the stack.

`wtc compose down` also disconnects shared services that `wtc` connected to the stack.

## Flags

| Flag | What it does |
|------|--------------|
| `-w <worktree>` | Run on this worktree's stack instead of the current one |

Everything after the flags goes to compose as it is.

## Related commands

- [wtc exec](/docs/exec): the short form for `compose exec` on a running service
- [wtc logs](/docs/logs): the short form for compose's logs
- [wtc down](/docs/down): remove the stack and its volumes
- [wtc list](/docs/list): the `project` field of `--json` is the name `wtc compose` passes

The MCP server has no tool for `wtc compose`. Agents use `wtc_exec`, `wtc_logs` and the other tools listed in [wtc mcp](/docs/mcp).

## FAQ

### Why does docker compose ps show nothing in my worktree?

Usually the branch tracks `.env` or you use a custom `envFile`, so compose does not see the worktree's `COMPOSE_PROJECT_NAME`. Run `wtc compose ps`, or pass `-p <project>` from `wtc list --json`.

### Can I use wtc compose run for one-off tasks like migrations?

Yes. `wtc compose run --rm web bin/setup` runs a one-off container in the worktree's stack. One-off `run` containers are not counted in `wtc list`'s status.

### Does wtc compose work with Podman?

Yes. It uses the same compose command `wtc` picked for everything else: `docker compose`, `podman compose`, `docker-compose`, `podman-compose`, or `WTC_COMPOSE_COMMAND`.
