---
title: "wtc stop: stop a worktree's stack and keep its data"
description: wtc stop stops the containers of a git worktree's Docker Compose stack without removing them, so volumes stay and wtc start resumes with the same data.
nav: wtc stop
order: 2
updated: 2026-12-19
---
`wtc stop` stops the containers of a worktree's Docker Compose stack without removing them, so [worktree-compose](/) keeps every volume and `wtc start` resumes the same containers with their data.

```text
wtc stop [worktrees...] [--all]
```

## Examples

```bash
wtc stop                 # inside a worktree: that worktree's stack
wtc stop fix-billing     # by branch
wtc stop 1 2             # by index
wtc stop --all           # every worktree, from anywhere
```

Without a global install, run `npx worktree-compose stop`.

## What it does

`wtc stop` runs `compose stop` on each selected stack. Containers are stopped, not removed, and all volumes are kept, including the anonymous ones images like postgres and redis create. `wtc list` then shows the stack as `exited`.

One failure doesn't stop the rest: every selected stack gets its turn, and the exit code is 1 if any stack failed to stop.

## Which worktrees it stops

Inside a worktree, `wtc stop` acts on that worktree and says so. From the main checkout, it stops every worktree. `--all` means every worktree from anywhere. You can name worktrees by index, branch, directory name, path, or `.` for the current one.

## Flags

| Flag | What it does |
|------|--------------|
| `--all` | Every worktree, even when run from inside one |

## What it does to your data

| | Containers | Volumes (your data) | Worktrees |
|-|-----------|---------------------|-----------|
| `wtc stop` | stopped, kept | kept | kept |

Nothing is deleted. The stack keeps its index, its ports and its compose project name, so the next `wtc start` brings it back on the same ports. If you want to free the disk space or start from an empty database, use [wtc down](/docs/down) instead.

## In the MCP server

The MCP tool `wtc_stop` does the same as `wtc stop` and takes `indices` and `all`. It is marked destructive so clients can ask before stopping running services; containers and volumes are kept. See [wtc mcp](/docs/mcp).

## Related commands

- [wtc start](/docs/start): resume the stopped containers
- [wtc restart](/docs/restart): stop, then start again, recreating changed services
- [wtc down](/docs/down): remove the stack and delete its volumes
- [wtc clean](/docs/clean): tear down every stack and remove worktrees that hold no work
- [wtc list](/docs/list): see which stacks are `up` or `exited`

## FAQ

### Does wtc stop delete my database?

No. `wtc stop` runs `compose stop`, which keeps the containers and every volume, anonymous ones included. `wtc start` resumes the same containers with their data.

### What is the difference between wtc stop and wtc down?

`wtc stop` keeps containers and volumes. `wtc down` removes the stack's containers, networks and volumes, which deletes its data, though the worktree, its index and its ports stay.

### How do I stop every worktree stack but keep the data?

Run `wtc stop --all`. Don't use `wtc clean` for this: it tears down every stack and deletes their volumes.
