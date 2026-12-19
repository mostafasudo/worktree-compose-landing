---
title: "wtc prune: tear down stacks of deleted worktrees"
description: wtc prune tears down the Docker Compose stacks left behind by git worktrees you already deleted, removing their containers and volumes. Live worktrees stay.
nav: wtc prune
order: 11
updated: 2026-12-19
---
`wtc prune` tears down the stacks of worktrees you already deleted with `git worktree remove` or `rm -rf`, and [worktree-compose](/) then forgets those worktrees and frees their index.

```text
wtc prune [--dry-run]
```

## Examples

```bash
wtc prune --dry-run      # see which orphaned stacks would go
wtc prune                # tear them down and forget them
```

Without a global install, run `npx worktree-compose prune`.

A typical case:

```bash
git worktree remove ../myapp-spike-cache   # the stack is still running
wtc list                                   # shows spike-cache (removed)
wtc prune                                  # tears it down, frees index 3
```

## What it does

When you delete a worktree before stopping its stack, the stack keeps running on its ports, and `wtc list` shows the worktree as `(removed)`. Its index stays reserved, because its stack may still hold those ports.

`wtc prune` acts on these **orphans only**. For each one it runs `compose down -v --remove-orphans`, which removes containers, networks and volumes, then forgets the worktree's record. Each orphan is re-checked right before teardown. It also runs `git worktree prune` when git still lists worktrees whose directory is gone.

Live worktrees are not touched. Neither is any worktree git still lists, such as a locked one on an unmounted drive, which shows as `(locked, missing on disk)` and keeps its index, record and stack until it is back.

When `wtc prune` forgets a worktree, it also deletes the compose override `wtc` generated for it in `.git/wtc/compose/`.

## Flags

| Flag | What it does |
|------|--------------|
| `--dry-run` | Show what would be torn down and forgotten; change nothing |

## What it does to your data

| | Containers | Volumes (your data) | Worktrees |
|-|-----------|---------------------|-----------|
| `wtc prune` | removed (deleted worktrees' stacks only) | **deleted** (those stacks only) | not applicable: they are already gone |

The exit code is 1 when a stack failed to come down. The MCP tool `wtc_prune` takes `dryRun` and is marked destructive: it deletes removed worktrees' volumes.

## Related commands

- [wtc list](/docs/list): find stacks shown as `(removed)`
- [wtc down](/docs/down): remove a live worktree's stack
- [wtc clean](/docs/clean): tear down every stack and remove worktrees that hold no work
- [wtc doctor](/docs/doctor): reports orphaned stacks and missing worktrees

## FAQ

### I deleted a worktree but its containers are still running. How do I remove them?

Run `wtc prune`. It finds stacks whose worktree is gone, tears them down with their volumes, and frees their index. Preview with `wtc prune --dry-run`.

### Does wtc prune touch my other worktrees?

No. It acts on orphans only. Live worktrees, and worktrees git still lists such as a locked one on an unmounted drive, are left alone.

### What is the difference between wtc prune and wtc clean?

`wtc prune` removes only the stacks of worktrees you already deleted. `wtc clean` tears down every stack, live ones included, and removes worktrees that hold no work.
