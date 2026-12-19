---
title: "wtc promote: copy a worktree's changes into your branch"
description: wtc promote copies a git worktree's changes into your current checkout as uncommitted changes, leaves wtc's env files behind and refuses to overwrite your work.
nav: wtc promote
order: 9
updated: 2026-12-19
---
`wtc promote` copies everything a worktree changed since it branched into the checkout you run it from, usually main, as uncommitted changes, so with [worktree-compose](/) you can review and commit a worktree's work in your own branch.

```text
wtc promote <worktree> [--force]
```

## Examples

```bash
wtc promote feature-auth          # by branch
wtc promote 2                     # by index
wtc promote ../myapp-fix-billing  # by path
wtc promote agent-1-auth && git add -A && git commit -m "feat: auth from agent 1"
```

Without a global install, run `npx worktree-compose promote feature-auth`.

## What it copies

`promote` takes exactly one worktree. It copies everything that worktree changed since it branched: committed, staged, unstaged and untracked. Deleted files are deleted, and renames are applied as delete plus add. That includes the branch's changes to its compose files and to env files it tracks.

Left out is what `wtc` put into the worktree:

- untracked env files (`.env`, `.env.local` and so on); templates like `.env.example` still promote;
- untracked copies of the compose files;
- the env files `wtc` recorded writing.

Symlinks are copied as symlinks. Directories such as submodules are skipped with a warning. `wtc promote` works without Docker: it needs no engine at all.

## When it refuses

Before writing anything, `wtc promote` refuses when it finds:

- **Conflicts.** A file it would touch has uncommitted or untracked changes in the target, unless the target already has identical content. Commit or stash first.
- **Reverts.** A file it would touch was also changed, in a commit, on the target branch since the worktree branched. Promote copies whole files, so this would silently undo those commits. Merge the target branch into the worktree first (the error prints the command), or pass `--force` to overwrite them anyway.
- **Unsafe paths.** A path that escapes the repository or passes through a symlinked directory on either side.
- **Promoting a worktree into itself.**

## Flags

| Flag | What it does |
|------|--------------|
| `--force` | Overwrite files the target branch changed since the worktree branched (the revert check) |

`--force` does not skip the conflict check: local edits in the target still stop it.

## What it does to your data

`wtc promote` does not touch any Docker stack, container or volume. It writes files in the checkout you run it from: it overwrites and deletes files there. The worktree and its stack stay as they are. The MCP tool `wtc_promote` does the same, into the checkout the server runs in, and is marked destructive so clients can ask before running it.

## Related commands

- [wtc list](/docs/list): find the index or branch of the worktree to promote
- [wtc down](/docs/down): remove the promoted worktree's stack
- [wtc clean](/docs/clean): tear down every stack and remove worktrees that hold no work
- [wtc exec](/docs/exec): run the tests in the worktree's stack before you promote

## FAQ

### Does wtc promote commit or merge?

No. It copies the worktree's changes into your current checkout as uncommitted changes. You review them and commit with `git add` and `git commit` yourself.

### Will wtc promote copy my worktree's .env into main?

No. Untracked env files that `wtc` wrote in the worktree stay behind. Env files the branch tracks, and templates like `.env.example`, are part of the branch's changes and do promote.

### Why does wtc promote say it would revert commits?

Your target branch changed a file the worktree also changed. Merge the target branch into the worktree first, using the command the error prints, then promote again. `--force` overwrites those changes instead.
