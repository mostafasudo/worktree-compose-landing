---
title: worktree-compose vs dwt (Docker Worktree)
description: dwt switches one Docker Compose stack between git worktrees; worktree-compose runs a stack per worktree in parallel. When each one is the better fit.
nav: vs dwt
order: 3
updated: 2026-12-19
---
[dwt](https://github.com/daikiymmt/dwt) (Docker Worktree) switches which git worktree's code your one set of containers runs, while [worktree-compose](/) (`wtc`) runs a separate stack for every worktree at the same time; they solve different problems.

```bash
# dwt: one stack, pointed at a worktree
go install github.com/daikiymmt/dwt/cmd/dwt@latest
dwt switch 2400          # containers now run worktree "2400"'s code
dwt switch main          # back to the main checkout

# worktree-compose: a stack per worktree, side by side
npm install -g worktree-compose
cd ../myapp-2400 && wtc start
```

## Short verdict

- **Pick dwt** if you work on one branch at a time, switch often, and want your infrastructure to keep running while the app containers follow you. It is light: one stack, no extra ports.
- **Pick worktree-compose** if two or more worktrees need to run at once: you and an agent, several agents, or a review branch next to your own work.

## How dwt works

dwt starts from a real annoyance: Compose bind mounts point at the main repository, so edits in a worktree don't show up in the running containers. dwt finds the services that bind-mount the repository, generates a `docker-compose.override.yml` that points those mounts at the worktree you pick, and recreates only those services. Unrelated services keep running. It records the active worktree in `.dwt-active`.

Named volumes are kept per branch with a suffix, so `db-data` becomes `db-data--feat-issue-2400`, and switching back reuses that branch's data. Volumes you list as shared, such as module caches, keep their names. It works without config; `dwt init` writes an optional `.dwt.yml` with services, the compose file, shared volumes and a `post-switch` hook (for example `make migrate-up`). It needs Git and Docker Compose v2.

## The differences

| | dwt | worktree-compose |
|---|---|---|
| Model | One stack, switched between worktrees | One stack per worktree |
| Worktrees running at once | One | As many as your machine holds |
| Language and install | Go, `go install` or a release binary | Node.js 20+, `npm install -g worktree-compose` |
| Config | Optional `.dwt.yml` | Optional `.wtcrc.json` |
| Database per branch | Yes, branch-suffixed named volumes | Yes, volumes per Compose project |
| Host ports | Unchanged: one stack, one set of ports | Allocated per worktree, kept across restarts |
| Files it writes | `docker-compose.override.yml` and `.dwt-active` (an existing override is backed up) | Env files and copies of untracked files, never a tracked file; its override lives in `.git/wtc/compose/` |
| `.env` and untracked files | Not documented | Copied from main, `localhost` ports rewritten |
| Hooks | `post-switch` | None of its own; your agent tool's hooks call `wtc` |
| Extras | `dwt status`, `--dry-run` | `list`, `promote`, `prune`, `clean`, `doctor`, MCP server |

Facts about dwt come from its [README](https://github.com/daikiymmt/dwt).

## Cost on your machine

This is where the two differ most. dwt keeps one stack, so switching recreates the app containers and adds no memory. worktree-compose runs a full stack per worktree, so three worktrees with Postgres and Redis run three of each. `wtc start --service web` and `shared` services (one Elasticsearch for every worktree, say) cut that down, but parallel stacks are never free.

## What worktree-compose does not do

- It doesn't switch one stack between worktrees. Each worktree has its own stack, and the main checkout's stack is yours to run with `docker compose`.
- It doesn't run hooks of its own after a start. Run migrations with `wtc exec`, or from your agent tool's setup script.
- It doesn't keep the same host ports for every branch. A worktree's app is on its own port, which `wtc list` shows.

## FAQ

### Can dwt run two worktrees at the same time?

Its README describes switching the active worktree, not running several in parallel. For parallel stacks, use a tool that gives each worktree its own Compose project, such as worktree-compose.

### Do both keep a separate database per branch?

Yes. dwt suffixes named volumes with the branch; worktree-compose gives each worktree its own Compose project, whose volumes are its own.

### Which one is lighter?

dwt, because it runs one stack. worktree-compose runs one per worktree, which is the point when work happens in parallel.
