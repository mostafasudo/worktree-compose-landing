---
title: "Postgres with git worktrees: a database per worktree"
description: Give every git worktree its own Postgres in Docker Compose, on its own port and volume, so branches stop running migrations against each other's schema.
nav: Postgres
order: 5
updated: 2026-12-19
---
To give every git worktree its own Postgres, run each worktree's Compose stack as its own project with its own host port and volume; [worktree-compose](/) (`wtc`) does that from your existing compose file and points `localhost:5432` in `.env` at the worktree's port.

```bash
npm install -g worktree-compose
git worktree add -b feature ../myapp-feature
cd ../myapp-feature
wtc start --wait
wtc exec db psql -U postgres
wtc list
```

Without a global install, `npx worktree-compose start --wait` does the same.

## A typical Postgres service

```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: postgres
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
```

```bash
# .env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres
```

## What collides between worktrees

- **Port 5432.** A second stack fails with `Bind for 0.0.0.0:5432 failed: port is already allocated`.
- **One database for every branch.** The quick fix is to skip the second Postgres and point every worktree at the first. Then branch A's migration adds a column, branch B's code doesn't know it, and a rollback on one branch breaks the other. With parallel AI agents this happens within minutes.
- **A shared volume.** A volume with a fixed `name:`, or one marked `external: true`, is the same volume in every project, so even separate Postgres containers would share data files.
- **`container_name: postgres`.** The second stack fails with `Conflict. The container name "/postgres" is already in use`.

## How worktree-compose fixes it

`wtc start` runs the worktree's stack as its own Compose project (`myapp-wt-1-feature`). Compose names volumes after the project, so `pgdata` becomes a separate volume per worktree, and each worktree has its own data directory.

Host ports come from `20000 + default port + worktree index`, moved up when taken and kept across restarts:

| | Main checkout | Worktree 1 | Worktree 2 | Worktree 3 |
|---|---|---|---|---|
| Postgres | 5432 | 25433 | 25434 | 25435 |

A hardcoded `"5432:5432"` and a fixed `container_name` are remapped at runtime through an override `wtc` generates, with Docker Compose 2.24.4 or newer. With an older Compose, write the port as `"${POSTGRES_PORT:-5432}:5432"` and remove `container_name`.

`wtc` copies `.env` from the main checkout on each start and rewrites `localhost:5432` (also `127.0.0.1`, `0.0.0.0` and `host.docker.internal`) to the worktree's port:

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:25433/postgres
```

Services inside the stack keep using `db:5432`: the name resolves to the worktree's own Postgres on the worktree's own network.

## Connecting to a worktree's Postgres

- **psql in the container:** `wtc exec db psql -U postgres`.
- **A GUI client or psql on the host:** connect to `localhost` on the worktree's port. `wtc list` shows it, and `wtc list --json` gives it to scripts.
- **From another worktree:** `wtc exec -w feature db psql -U postgres` names the worktree.

## Starting with data instead of an empty database

A new worktree stack starts with an empty volume, so you migrate and seed it. To start from what the main checkout already has, seed the volume:

```json
{ "seedVolumes": ["pgdata"] }
```

Or pass `wtc start --seed` once. On the worktree stack's first start, `wtc` copies the main checkout stack's `pgdata` volume into the worktree's. Containers writing to the source are paused for the copy and resumed right after, so the copy is one moment's state. After that the two databases are independent. `wtc down` removes the worktree's volume, so the next start seeds again.

One thing to know: the official image runs scripts in `/docker-entrypoint-initdb.d` only when the data directory is empty, so a seeded volume skips them.

## Settings that defeat isolation

`wtc doctor` reports these before they bite:

- a top-level volume with a fixed `name:` or `external: true`, which every stack shares;
- a host directory outside the repository mounted as the data directory (`/data/pg:/var/lib/postgresql/data`), which every stack mounts;
- a host port written into a service's `environment`, which clients on the host follow to the main checkout's database.

A bind mount inside the repository, such as `./pgdata:/var/lib/postgresql/data`, resolves inside each worktree's own directory. `wtc` doesn't copy a database directory into a worktree, so each one starts fresh. It also isn't a Docker volume, so `wtc down` doesn't delete it.

## Should Postgres be shared instead?

Usually not. `wtc` can share a heavy service with the main checkout (`"shared": ["elasticsearch"]`), but a shared database brings the migration clashes back. Keep Postgres per worktree, and share search or message brokers if memory is tight.

## FAQ

### How do I run two Postgres containers on one machine?

Give each its own host port and its own volume. With git worktrees, `wtc start` in each worktree does both.

### Does each worktree get its own Postgres volume?

Yes. Each stack is its own Compose project, and Compose names volumes after the project.

### Will wtc down delete my database?

It deletes that worktree's stack and its volumes, so yes for that worktree. `wtc stop` keeps the data, and `wtc down --keep-volumes` keeps the named volumes.
