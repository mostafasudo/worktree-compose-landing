---
title: "wtc clean: tear down every worktree stack"
description: wtc clean tears down every worktree's Docker Compose stack, deleting their volumes, and removes worktrees that hold no work. Preview it with --dry-run.
nav: wtc clean
order: 10
updated: 2026-12-19
---
`wtc clean` ends the session for every worktree: [worktree-compose](/) tears down every stack it knows, which deletes their volumes, then removes the worktrees that hold no work of their own.

```text
wtc clean [--dry-run] [--force] [--keep-worktrees] [--sweep]
```

## Examples

```bash
wtc clean --dry-run          # print exactly what would happen; change nothing
wtc clean                    # tear down every stack, remove worktrees with no work
wtc clean --keep-worktrees   # tear down every stack, keep every worktree
wtc clean --sweep            # also remove stacks whose worktree directory is gone
```

Without a global install, run `npx worktree-compose clean --dry-run`.

## What it does

1. **Tears down every stack `wtc` knows**, all live worktrees and all orphans, with `compose down -v --remove-orphans`. This deletes their volumes, including the stacks of worktrees that step 2 keeps and with `--keep-worktrees`.
2. **Removes worktrees that hold no work of their own** (skipped with `--keep-worktrees`). The main checkout and the worktree you run `clean` from are never removed. Each kept worktree is listed with the reason.
3. **Sweeps leftover containers, networks and volumes** of stacks this checkout owns, one at a time. Stacks only named like this repo's (another clone with the same directory name) are listed and never removed. Volumes and networks of a project with no container left are listed, never removed.
4. **Runs `git worktree prune`** and forgets the records of removed worktrees and torn-down orphans. Worktrees that stay keep their index.

Kept unless you pass `--force`:

- uncommitted changes, tracked or untracked, other than the files `wtc` itself wrote there;
- a detached HEAD with commits no branch, tag or remote contains;
- submodules with commits not pushed to any remote;
- locked worktrees.

An edit to an env file the branch tracks counts as your work: `wtc` never writes those.

## Flags

| Flag | What it does |
|------|--------------|
| `--dry-run` | Print exactly what would be stopped, removed and swept; change nothing, not even `wtc`'s registry |
| `--force` | Also remove worktrees with uncommitted changes, unreachable commits, unpushed submodule commits, and locked ones |
| `--keep-worktrees` | Tear down the stacks (deleting their volumes), keep every worktree |
| `--sweep` | Also remove `<repo>-wt-<n>-...` stacks whose working directory no longer exists, such as wtc 0.2 leftovers, judged from their containers. Never a stack whose directory exists |

## What it does to your data

| | Containers | Volumes (your data) | Worktrees |
|-|-----------|---------------------|-----------|
| `wtc clean` | removed (every stack) | **deleted** (every stack) | removed unless they hold work; never main or the current one |
| `wtc clean --keep-worktrees` | removed (every stack) | **deleted** (every stack) | kept |

To stop everything but keep the data, use `wtc stop --all`. To remove one stack, use `wtc down` inside that worktree. In a hook that tears down a single worktree, use `wtc down`, never `wtc clean`.

The exit code is 1 when a stack, removal or sweep failed; worktrees kept on purpose don't count. The MCP tool `wtc_clean` takes `force`, `keepWorktrees`, `dryRun` and `sweep`, and is marked destructive.

## Related commands

- [wtc down](/docs/down): remove one worktree's stack
- [wtc stop](/docs/stop): stop every stack and keep the data
- [wtc prune](/docs/prune): tear down only the stacks of worktrees you already deleted
- [wtc promote](/docs/promote): bring a worktree's work into your branch before you clean

## FAQ

### Does wtc clean delete my database?

Yes, for every worktree stack. `wtc clean` runs `compose down -v` on each, which deletes their volumes, also with `--keep-worktrees`. The main checkout's own stack is not managed by `wtc`. Run `wtc clean --dry-run` first.

### Will wtc clean delete a worktree with uncommitted work?

No. Worktrees with uncommitted changes, unreachable commits, unpushed submodule commits, or a lock are kept and listed with the reason. `--force` removes them too and discards that work.

### Why did wtc clean leave some volumes behind?

Volumes and networks of a project with no container left carry no working directory, so `wtc` can't prove they are this checkout's. It lists them and never removes them. Inspect one with `docker volume ls --filter label=com.docker.compose.project=<project>` before removing anything yourself.
