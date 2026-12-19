---
title: worktree-compose vs docker compose -p and COMPOSE_PROJECT_NAME
description: Running a Compose stack per git worktree by hand with -p or COMPOSE_PROJECT_NAME works. Here is what it leaves to you, and when worktree-compose helps.
nav: vs docker compose -p
order: 1
updated: 2026-12-19
---
`docker compose -p` and `COMPOSE_PROJECT_NAME` give each git worktree its own containers, networks and volumes, but you still pick ports, fix `.env`, copy untracked files and clean up yourself; [worktree-compose](/) builds on the same project-name isolation and automates the rest.

```bash
# by hand, in each worktree
docker compose -p myapp-feature up -d

# with worktree-compose
wtc start
```

## Short verdict

- **Use plain Compose** when you have one or two long-lived worktrees, your compose file already reads its host ports from variables, and you don't mind editing each worktree's `.env` once. It needs no extra tool.
- **Use worktree-compose** when worktrees come and go every day, for example with parallel AI coding agents, when the compose file has hardcoded ports or `container_name`, or when you want teardown that never removes the wrong stack.

## What -p and COMPOSE_PROJECT_NAME actually do

Compose names every container, network and volume after the project. A different project name means a separate stack. Docker's docs give the [order of precedence](https://docs.docker.com/compose/how-tos/project-name/): the `-p` flag, then the `COMPOSE_PROJECT_NAME` environment variable, then the top-level `name:` in the compose file, then the base name of the project directory.

That last default already differs per worktree, since `../myapp-feature` has a different base name than `myapp`. So the project name is rarely what breaks first. What breaks is what the project name doesn't cover:

- **Host ports.** Two projects can't both publish `5432` on the host. The second fails with `port is already allocated`.
- **`container_name`.** A fixed name ignores the project, so the second stack fails with `The container name "/db" is already in use`.
- **A `name:` at the top of the compose file**, or a `COMPOSE_PROJECT_NAME` in a `.env` you copied from main. Both make every worktree the same project again.
- **Volumes and networks with a fixed `name:` or `external: true`.** Shared across projects by design.

## The manual approach, in full

```yaml
# compose.yaml, edited once
services:
  db:
    image: postgres:17
    ports:
      - "${DB_PORT:-5432}:5432"
  web:
    build: .
    ports:
      - "${WEB_PORT:-3000}:3000"
```

```bash
# in each new worktree
cp ../myapp/.env .env
cat >> .env <<'ENV'
COMPOSE_PROJECT_NAME=myapp-feature
DB_PORT=5433
WEB_PORT=3001
ENV
# then fix DATABASE_URL=...localhost:5432 to 5433 by hand
docker compose up -d --build
```

This is a fine setup, and many teams run it for years. [COMPOSE_PROJECT_NAME per worktree](/guides/compose-project-name-per-worktree) covers it step by step.

## The differences

| | Plain Compose (-p / COMPOSE_PROJECT_NAME) | worktree-compose |
|---|---|---|
| Separate containers, networks, volumes | Yes, per project name | Yes, same mechanism (`myapp-wt-1-feature`) |
| Host ports per worktree | You pick and track them | Allocated, recorded in `.git/wtc/state.json`, kept across restarts |
| Hardcoded ports, `container_name`, pinned subnets | Edit the compose file | Remapped at runtime by a generated override (Compose 2.24.4+), file untouched |
| `.env` in a new worktree | Copy it yourself | Copied from main on every start |
| `localhost:5432` in `DATABASE_URL` | Edit by hand | Rewritten to the worktree's port |
| Untracked certs, env files, `.worktreeinclude` files | Copy by hand | Copied when the worktree lacks them |
| Which stack belongs to which worktree | Your naming scheme | `wtc list` shows index, branch, status, URL and ports |
| Teardown | `docker compose -p <name> down -v` per stack | `wtc down` for one, `wtc prune` for deleted worktrees, `wtc clean` for all |
| Copy a branch's changes back | `git` as usual | `wtc promote <worktree>` as uncommitted changes |
| Agents | Agents run the commands you document | Agent skill and MCP server |
| Extra install | None | Node.js 20+, `npm install -g worktree-compose` |

## What worktree-compose does not do

- It doesn't replace Compose. It calls `docker compose` (or Podman's) with `-p` on every call. If you understand the manual approach, you understand what `wtc` does.
- It doesn't manage the main checkout's stack. Run `docker compose` there as usual.
- It doesn't make stacks cheaper. Three worktrees running Postgres means three Postgres processes. `shared` services and `--service` help, but the RAM is still yours.
- It doesn't remap host port ranges (`"8000-8010:8000-8010"`) or `network_mode: host`. `wtc doctor` reports both.
- With Docker Compose older than 2.24.4 it can't remap hardcoded ports. You write them as `${VAR:-default}`, the same edit as the manual approach.

## FAQ

### Is COMPOSE_PROJECT_NAME enough to run two worktrees?

Only if the compose file has no fixed host ports and no `container_name`. Otherwise you also need different host ports per worktree, which is the part most people end up scripting.

### Does worktree-compose use -p under the hood?

Yes. It passes `-p <project>` on every compose call and writes `COMPOSE_PROJECT_NAME` into the worktree's `.env`, so a plain `docker compose ps` in the worktree reaches the same stack when that `.env` is untracked. With a tracked `.env` or a custom `envFile`, use `wtc compose`.

### Can I mix both approaches?

Yes. `wtc` reads `${VAR:-default}` ports you already wrote and sets them per worktree, so a compose file prepared for the manual approach works as it is.
