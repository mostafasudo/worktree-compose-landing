---
title: "wtc logs: read the logs of a worktree's stack"
description: wtc logs shows the logs of a git worktree's Docker Compose stack, or of the services you name, from any directory. --tail limits lines and -f follows.
nav: wtc logs
order: 7
updated: 2026-12-19
---
`wtc logs` shows the logs of a worktree's Docker Compose stack, or of the services you name, so with [worktree-compose](/) you read the worktree's own containers and not the main checkout's.

```text
wtc logs    [-w <worktree>] [services...] [--tail <lines>] [--since <time>] [-f]
```

## Examples

```bash
wtc logs                       # every service of this worktree's stack
wtc logs web --tail 50         # the last 50 lines of web
wtc logs web worker -f         # follow two services
wtc logs -w fix-billing db     # another worktree's db service
```

Without a global install, run `npx worktree-compose logs web --tail 50`.

## What it does

`wtc logs` shows the stack's logs with its project name, compose files and ports, from any directory. Inside a worktree it acts on that worktree's stack; `-w` names another one, by index, branch, directory name, path, or `.`. From the main checkout, `wtc logs` asks for `-w`.

## Flags

| Flag | What it does |
|------|--------------|
| `-w <worktree>` | Read this worktree's stack instead of the current one |
| `--tail <lines>` | Show only the last lines |
| `--since <time>` | Show logs since this time |
| `-f` | Follow the logs |

## When a service fails

When a stack is up but a service fails, `wtc list` names the service and `wtc logs <service>` shows why. `wtc start --wait` fails with both: the services that are unhealthy or exited with an error, and their last log lines.

## In the MCP server

The MCP tool `wtc_logs` takes `services`, `worktree`, `tail` (default 100) and `since`, and returns the end of the stack's logs. It is read-only, and it does not wait in line behind tools that change stacks. See [wtc mcp](/docs/mcp).

## Related commands

- [wtc list](/docs/list): find the service that is unhealthy or exited
- [wtc exec](/docs/exec): run a command in the container to dig further
- [wtc restart](/docs/restart): recreate a service after a fix
- [wtc doctor](/docs/doctor): check the engine, ports and isolation

## FAQ

### How do I see why a service in my worktree stack is failing?

Run `wtc list` to see which service is unhealthy or exited, then `wtc logs <service> --tail 50`. `wtc start --wait` prints the failing services and their last log lines on its own.

### Can I follow the logs of one worktree from the main checkout?

Yes: `wtc logs -w <worktree> <service> -f`. Without `-w`, from the main checkout, `wtc logs` asks which worktree.

### Is wtc logs different from docker compose logs?

It runs compose's logs on the right stack for you, with the worktree's project name and compose files. A plain `docker compose logs` in the worktree also works when the root env file is an untracked `.env`, because `wtc` writes `COMPOSE_PROJECT_NAME` there; with a tracked `.env` or a custom `envFile`, use `wtc logs`.
