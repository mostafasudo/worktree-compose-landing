---
title: "wtc restart: apply changes to a worktree's stack"
description: wtc restart stops a git worktree's Docker Compose stack and starts it again, recreating changed services while keeping its volumes and host ports.
nav: wtc restart
order: 3
updated: 2026-12-19
---
`wtc restart` stops a worktree's Docker Compose stack and then does everything `wtc start` does, so [worktree-compose](/) recreates the services you changed while the stack keeps its volumes and its host ports.

```text
wtc restart [worktrees...] [the flags of start]
```

## Examples

```bash
wtc restart --wait            # this worktree, return when it is healthy
wtc restart .                 # the worktree that contains the current directory
wtc restart fix-billing       # by branch
wtc restart --all --no-build  # every worktree, without rebuilding images
```

Without a global install, run `npx worktree-compose restart --wait`.

## What it does

`wtc restart` runs `compose stop`, then everything `start` does, with `up -d --build --remove-orphans`:

- unchanged services start again;
- changed services are recreated, keeping their volumes;
- containers of services you removed from the compose file go away.

Like `start`, it first copies the untracked files the stack needs from the main checkout and brings its env files up to date. Env options (`--env`, `--workspace`) and selectors are validated before anything is stopped, so a typo never leaves stacks stopped.

## When to use it

Use `wtc restart` after changing the compose file, a Dockerfile, env values or the `wtc` config. Also restart a worktree you moved with `git worktree move`, so bind mounts follow the new path.

If you started only some services with `wtc start --service web`, the selection is remembered for the worktree: `wtc restart` brings up the same services. `--all-services` brings up everything again.

With a custom `envFile`, a plain `docker compose up` in the worktree does not load the runtime remapping's `COMPOSE_FILE` unless you pass `--env-file`. `wtc restart .` takes care of that.

## Which worktrees it restarts

Inside a worktree, `wtc restart` acts on that worktree. From the main checkout, it restarts every worktree. `--all` means every worktree from anywhere.

## Flags

`wtc restart` takes the flags of [wtc start](/docs/start):

| Flag | What it does |
|------|--------------|
| `--all` | Every worktree, even when run from inside one |
| `--wait` | Return once every service is running and healthy, or fail with the services that are not |
| `--wait-timeout <seconds>` | How long `--wait` waits (default 300; implies `--wait`) |
| `--service <name>` | Only this service and what it depends on; repeatable; remembered |
| `--all-services` | Every service again, forgetting `--service` |
| `--seed` / `--no-seed` | Copy the main checkout stack's volumes into a stack that has none yet, or don't |
| `--env <name>` | Env filename to copy and inject for this run |
| `--workspace <name>` | Workspace to also inject env into; repeatable |
| `--no-build` | Run `compose up -d` without `--build` |

## What it does to your data

| | Containers | Volumes (your data) | Worktrees |
|-|-----------|---------------------|-----------|
| `wtc restart` | stopped, then started; changed services recreated | kept | kept |

The stack keeps its ports. The MCP tool `wtc_restart` does the same as `wtc restart --wait` and is marked destructive so clients can ask before interrupting running services; volumes are kept.

## Related commands

- [wtc start](/docs/start): the first start, and its full list of steps
- [wtc stop](/docs/stop): stop without starting again
- [wtc down](/docs/down): remove the stack and start fresh
- [wtc logs](/docs/logs): see why a service failed after a restart

## FAQ

### Does wtc restart lose my data?

No. Changed services are recreated with their volumes kept, and the stack keeps its host ports. Only `wtc down`, `wtc prune` and `wtc clean` delete volumes.

### Do I need wtc restart after editing .env?

Yes, when the change should reach the containers. Put lasting values in the main checkout's env file or in `envOverrides`: edits made only in a worktree's copy of the configured env file are lost on the next start.

### Why did my ports stay the same after restart?

That is by design. A stack keeps its ports across restarts; a port moves only when the stack was not running and something else took it.
