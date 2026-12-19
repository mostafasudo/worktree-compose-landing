---
title: "wtc down: remove one worktree's stack and volumes"
description: wtc down removes one git worktree's Docker Compose stack, its containers, networks and volumes, and leaves every other stack and the worktree in place.
nav: wtc down
order: 4
updated: 2026-12-19
---
`wtc down` removes the Docker Compose stack of the worktrees you select, with its containers, networks and volumes, so [worktree-compose](/) deletes that stack's data and leaves every other stack alone.

```text
wtc down [worktrees...] [--all] [--keep-volumes]
```

## Examples

```bash
wtc down                     # inside a worktree: remove that worktree's stack
wtc down agent-2-auth        # from anywhere, by branch
wtc down 3                   # by index
wtc down --keep-volumes      # remove the containers, keep the named volumes
```

Without a global install, run `npx worktree-compose down`.

## What it does

`wtc down` runs `compose down -v` on each selected stack: containers, networks and volumes are removed. **This deletes the stack's data.** `--keep-volumes` keeps the named volumes.

The worktree itself, its index and its ports stay. The next `wtc start` brings up a fresh stack in the same place, on the same ports. With `seedVolumes`, that next start seeds the volumes from the main checkout again, because `wtc down` removed them.

A network that a container of another project is attached to stays, and `wtc down` names it. For shared services (the `shared` config key), `wtc down` disconnects the main checkout's container it connected itself, and nothing else.

## Which worktrees it removes

Inside a worktree, `wtc down` acts on that worktree and says so. From the main checkout, it asks which, because it deletes data: name the worktrees or pass `--all`. Selectors are an index, a branch, a directory name, a path, or `.`.

This is how you remove one stack without touching the others. `wtc clean` ends every worktree's stack. In a hook that tears down one worktree (an agent tool's archive or teardown step), use `wtc down`, never `wtc clean`.

## Flags

| Flag | What it does |
|------|--------------|
| `--all` | Every worktree's stack |
| `--keep-volumes` | Keep the named volumes |

## What it does to your data

| | Containers | Volumes (your data) | Worktrees |
|-|-----------|---------------------|-----------|
| `wtc down` | removed (the selected stacks only) | **deleted** (those stacks only; kept with `--keep-volumes`) | kept |

The exit code is 1 when a stack failed to come down. The MCP tool `wtc_down` does the same, takes `indices`, `all` and `keepVolumes`, and is marked destructive so clients can ask before running it. From the main checkout it needs a worktree named.

## Related commands

- [wtc stop](/docs/stop): stop the containers and keep every volume
- [wtc clean](/docs/clean): tear down every stack and remove worktrees that hold no work
- [wtc prune](/docs/prune): tear down stacks of worktrees you already deleted
- [wtc start](/docs/start): bring up a fresh stack after `down`

## FAQ

### Does wtc down delete my database?

Yes, if the database lives in a volume of that stack. `wtc down` runs `compose down -v`, which deletes the stack's volumes. Pass `--keep-volumes` to keep the named volumes. The main checkout's stack and other worktrees' stacks are not touched.

### Does wtc down remove the git worktree?

No. The worktree, its index and its ports stay. Remove the worktree with `git worktree remove`; if its stack is still around after that, `wtc prune` tears it down.

### What is the difference between wtc down and wtc clean?

`wtc down` removes the stacks you select. `wtc clean` tears down every stack `wtc` knows, deleting all their volumes, and removes worktrees that hold no work of their own.
