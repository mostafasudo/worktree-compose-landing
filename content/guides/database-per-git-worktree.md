---
title: One database per git worktree (Postgres, MySQL, Redis)
description: Give every git worktree its own Postgres, MySQL or Redis from your existing Docker Compose file, optionally seeded from the main checkout's data.
nav: Database per worktree
order: 4
updated: 2026-12-19
---
To give every git worktree its own database, run each worktree's Compose stack as its own project, so its Postgres, MySQL or Redis gets its own container, port and named volume; [worktree-compose](/) (`wtc`) does that from the compose file you already have.

```bash
npm install -g worktree-compose
cd ../myapp-feature
wtc start --wait --seed    # own database, started from a copy of the main checkout's data
wtc exec db psql -U app    # this worktree's Postgres, not main's
```

Without a global install, run `npx worktree-compose start --wait --seed`. Leave out `--seed` to start from an empty database.

## Why one shared dev database hurts

The quick way to run a second worktree is to point it at the database the main checkout already runs on `localhost:5432`. It works until two branches touch the schema:

- branch A adds a column and migrates; branch B's code now runs against a schema it doesn't know;
- a rollback on one branch drops what the other branch added;
- tests on one branch read rows another branch's tests left behind;
- with several AI coding agents, three of them may run migrations against the same Postgres at once.

None of this is a bug in your code, which makes it slow to spot. Each branch needs a database that matches its own migrations.

## How a Compose project per worktree isolates the data

Compose names volumes after the project. In the main checkout, `postgres_data` becomes the volume `myapp_postgres_data`. In a worktree that runs as the project `myapp-wt-1-feature`, it becomes `myapp-wt-1-feature_postgres_data`. Same compose file, different volume, different data. The image's anonymous volumes (Postgres and Redis create one when you declare none) are per container, so they are separate too.

Inside the stack nothing changes: the app still connects to `db:5432` on the stack's own network. Only the host port differs, so tools on your machine reach each worktree's database on its own port:

| Database | Main checkout | Worktree 1 | Worktree 2 |
|---|---|---|---|
| Postgres | 5432 | 25433 | 25434 |
| MySQL | 3306 | 23307 | 23308 |
| Redis | 6379 | 26380 | 26381 |

Those are where new ports start (`20000 + default port + worktree index`). A port that is taken moves up to the next free one. `wtc list` shows the real ones.

## What still shares data

A separate project is not enough when the compose file pins data in one place. `wtc start` and `wtc doctor` warn about the first two:

- a top-level volume with a fixed `name:` (or `external: true`): every stack mounts the same volume. A `name:` that contains `${COMPOSE_PROJECT_NAME}` is per stack and fine;
- a host directory outside the repository mounted read-write, such as `/data/pg:/var/lib/postgresql/data`: every stack mounts the same directory;
- a `localhost:5432` in the worktree's `DATABASE_URL`, which still reaches the main checkout's database.

worktree-compose fixes the last one. When it copies `.env` from the main checkout, it rewrites `localhost` ports to the worktree's:

```bash
# main checkout .env
DATABASE_URL=postgresql://app:app@localhost:5432/app

# worktree 1 .env, after wtc start
DATABASE_URL=postgresql://app:app@localhost:25433/app
```

The same goes for `127.0.0.1`, `0.0.0.0`, `[::1]`, `host.docker.internal` and `*.localhost`. A bare `DB_PORT=5432` that the compose file doesn't use for the port needs an `envOverrides` entry.

## Start from the main checkout's data

A new stack starts with empty volumes: a database to create, migrate and seed, and caches to refill. To skip that, seed it:

```json
{ "seedVolumes": ["postgres_data", "redis_data"] }
```

With `seedVolumes` in `.wtcrc.json`, or `wtc start --seed` for all volumes, the first start of a worktree stack copies the main checkout stack's named volumes into the worktree's. After that the two are independent: migrations in the worktree never touch main's data.

- A volume is copied only when the worktree stack doesn't have it yet. `wtc down` removes the stack's volumes, so the next start seeds again.
- Containers writing to the source volume are paused for the copy and resumed right after, so the copy is one moment's state. If a writer can't be paused, nothing is copied and `wtc start` says so.
- Volumes with a fixed `name:` are shared anyway and are not copied.

Bind-mounted database files are different: `wtc` does not copy a service's data directory or a `*.sqlite3` file into a worktree, because a copy taken while main's stack writes to it is not consistent. List the path in `sync` if you want it copied anyway.

## Share the heavy services, not the database

Some services are expensive to run per worktree and safe to share: a search index, a message broker. List them as shared:

```json
{ "shared": ["elasticsearch", "kafka"] }
```

A shared service runs once, in the main checkout's stack, and each worktree stack reaches it under the same name. Whatever lives in it is shared too: indices, topics, queues. A database usually stays per worktree for that reason. Shared services need Docker Compose 2.24.4 or newer and must be running in the main checkout.

## Keeping and deleting the data

- `wtc stop` stops the containers and keeps every volume. `wtc start` resumes with the same data.
- `wtc down` in a worktree removes that stack and its volumes. `--keep-volumes` keeps the named ones.
- `wtc clean` removes every worktree's stack and deletes all their volumes. Preview with `wtc clean --dry-run`.

## FAQ

### How do I run a separate Postgres for each git worktree?

Run each worktree's compose stack as its own project with its own host port. `wtc start` in the worktree does both, and rewrites `localhost:5432` in its `.env` to the new port.

### Can a worktree start with a copy of my local database?

Yes, if the data lives in a named volume. Set `seedVolumes` or run `wtc start --seed`: the first start copies the main checkout stack's volumes into the worktree's.

### Does each worktree database use a lot of resources?

Each one is a full container. For big stacks, start only what you need with `wtc start --service web`, and share heavy services that hold no branch-specific data.
