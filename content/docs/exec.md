---
title: "wtc exec: run a command in a worktree's container"
description: wtc exec runs a command in a service container of a git worktree's own Docker Compose stack, from any directory, and passes its exit code through.
nav: wtc exec
order: 6
updated: 2026-12-19
---
`wtc exec` runs a command in a running service container of a worktree's own Docker Compose stack, from any directory, so [worktree-compose](/) reaches that worktree's container instead of the main checkout's.

```text
wtc exec    [-w <worktree>] <service> <command...>
```

## Examples

```bash
wtc exec web bin/test                        # tests in this worktree's web container
wtc exec web sh                              # a shell in it
wtc exec -w agent-1-auth backend npm test    # another worktree, by branch
wtc exec -w 2 web bin/test                   # another worktree, by index
```

Without a global install, run `npx worktree-compose exec web bin/test`.

## What it does

`wtc exec` runs the command in the stack's running container for that service, with the stack's project name, compose files and ports. When the terminal is not interactive, it runs without a TTY. The command's exit code is `wtc`'s, so it works in scripts.

Inside a worktree, `wtc exec` acts on that worktree's stack. `-w` names another one, by index, branch, directory name, path, or `.`. From the main checkout, `wtc exec` asks for `-w`.

## Why not docker exec?

A `docker exec web ...` copied from a project's scripts or Makefile reaches the main checkout's container. Worktree containers are named after their compose project, such as `myapp-wt-1-feature-web-1`, so the short name points at the wrong stack. `wtc exec` finds the right container for you.

The same goes for a fixed `container_name` in the compose file: `wtc` drops it at runtime for worktree stacks (Docker Compose 2.24.4 or newer), so the container gets a project-based name there.

## Flags

| Flag | What it does |
|------|--------------|
| `-w <worktree>` | Run in this worktree's stack instead of the current one |

## In the MCP server

The MCP tool `wtc_exec` takes `service`, `command` (an array of strings), `worktree` and `timeoutSeconds` (default 600). It runs `compose exec` with no TTY and returns the exit code and the end of the output. There is no shell, so for pipes pass `["sh", "-c", "..."]`. The command can delete data in the container, so the tool is marked destructive and clients can ask before running it. A non-zero exit comes back as `isError`. See [wtc mcp](/docs/mcp).

## Related commands

- [wtc logs](/docs/logs): read a service's logs when a command fails
- [wtc compose](/docs/compose): run any other compose command, such as `run --rm`
- [wtc list](/docs/list): see which services are running
- [wtc start](/docs/start): start the stack before you exec into it

## FAQ

### Why does docker exec hit the wrong database in my worktree?

Because `docker exec <name>` uses a container name, and the short name belongs to the main checkout's stack. Worktree containers carry the project name. Use `wtc exec <service> <command>`.

### Does wtc exec return the command's exit code?

Yes. The exit code of the command is `wtc`'s exit code, so `wtc exec web bin/test` fails a script when the tests fail.

### Can I run wtc exec from the main checkout?

Yes, with `-w` to say which worktree: `wtc exec -w fix-billing web bin/test`. Without `-w` there, it asks for one.
