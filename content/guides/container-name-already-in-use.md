---
title: Fix "container name is already in use" in git worktrees
description: A fixed container_name in docker-compose.yml makes a second git worktree fail with "The container name /db is already in use". Why, and two ways to fix it.
nav: Container name in use
order: 3
updated: 2026-12-19
---
A second git worktree fails with "The container name "/db" is already in use" because a fixed `container_name:` ignores the Compose project name, so remove it or make it per project, or let [worktree-compose](/) (`wtc`) drop it at runtime without touching the file.

```bash
npm install -g worktree-compose
cd ../myapp-feature        # the second worktree
wtc start --wait           # container_name dropped at runtime, old name kept as an alias
wtc doctor                 # what was remapped, and what could not be
```

Without a global install, run `npx worktree-compose start --wait`.

## The error

```text
Error response from daemon: Conflict. The container name "/db" is already in use by container "3f2a9c...". You have to remove (or rename) that container to be able to reuse that name.
```

It comes from a compose file like this one:

```yaml
services:
  db:
    image: postgres:17
    container_name: db
```

## Why the project name doesn't help

Compose normally names containers after the project: `myapp-db-1` in the main checkout, `myapp-feature-db-1` in a worktree. That prefix is what lets two copies of a stack live side by side. A `container_name:` replaces the whole name, prefix included. Docker container names are unique per daemon, so the second worktree asks for a name the first one already holds.

That is why setting `COMPOSE_PROJECT_NAME`, `-p` or `name:` fixes networks and volumes but not this. The fixed name wins over all of them.

## The manual fix

Pick one:

1. Remove `container_name` and let Compose name the container. Other containers reach it by its service name (`db`) on the stack's network, so most apps need no change.
2. Keep a readable name but make it per project:

```yaml
services:
  db:
    image: postgres:17
    container_name: ${COMPOSE_PROJECT_NAME:-myapp}-db
```

Then give each worktree its own `COMPOSE_PROJECT_NAME` in its `.env`. The main checkout still gets `myapp-db`.

Either way, look for scripts that use the old name. A `docker exec db psql` in a Makefile now fails, or worse, reaches the main checkout's container from inside a worktree.

## What worktree-compose does

`wtc start` leaves the compose file alone and writes an override for each worktree stack in `.git/wtc/compose/`:

```yaml
# .git/wtc/compose/myapp-wt-1-feature.yaml (generated, rewritten on every start)
services:
  db:
    container_name: !reset null
    networks:
      default:
        aliases:
          - "db"
```

- `container_name: !reset null` drops the fixed name, so Compose names the container after the worktree's project: `myapp-wt-1-feature-db-1`.
- The old name stays a network alias on the stack's own networks. A container that connects to `db`, or to a `container_name` like `mydb` set in `DB_HOST=mydb`, still does, and reaches this worktree's copy.
- `!reset` needs Docker Compose 2.24.4 or newer. `wtc` checks once per run that the engine applies it. With an older Compose it remaps nothing and warns, and you use the manual fix above.

Use `wtc exec` instead of `docker exec <name>` in a worktree. `wtc exec db psql -U app` runs in this worktree's `db` container from any directory. `docker exec db ...` copied from a script reaches the main checkout's container.

## When wtc leaves container_name alone

The runtime remap has documented exceptions. In these cases `container_name` stays as written, and `wtc doctor` says why:

- the worktree's own `compose.override.yaml` (or `docker-compose.override.yml`) sets `container_name` for that service, which an override from `wtc` would discard;
- another service joins the container by name, through `network_mode: container:mydb`, `volumes_from`, `ipc` or `pid`, because an alias can't stand in for the container itself;
- you set `COMPOSE_FILE` yourself, in your environment, the root env file, the main checkout's `.env`, `envOverrides` or a worktree's own `.env`; then `wtc` remaps nothing.

The alias is also not added on a network every stack shares (a fixed `name:` or `external: true`), where it would answer for all of them, nor for a service with `network_mode`.

For any of these, use the manual fix for that service.

## FAQ

### How do I fix "container name is already in use" with docker compose?

Remove the container that holds the name (`docker rm -f db`), or stop asking for a fixed name. For two copies of the same stack, remove `container_name` or make it `${COMPOSE_PROJECT_NAME:-myapp}-db`.

### Does container_name work with COMPOSE_PROJECT_NAME?

Not by itself. A fixed `container_name` is used as written, with no project prefix. Put `${COMPOSE_PROJECT_NAME}` inside the value if you want both.

### Will my app still find the database by its old container name?

Inside a worktree stack started by worktree-compose, yes. The old name is kept as a network alias on that stack's own networks, so it resolves to that worktree's container.

### Does worktree-compose edit docker-compose.yml?

No. It never writes a file git tracks. The remap lives in a generated override in `.git/wtc/compose/`, outside your working tree.
