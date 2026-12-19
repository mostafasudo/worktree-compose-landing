---
title: "Rails with git worktrees: a database per worktree"
description: Run a Rails app and its Postgres in several git worktrees at once. Each worktree gets its own ports, containers and database, with no edits to compose.yaml.
nav: Rails
order: 1
updated: 2026-12-19
---
To run a Rails app in several git worktrees at once, give each worktree its own Compose project, host ports and Postgres volume; [worktree-compose](/) (`wtc`) does that from your existing `compose.yaml`, and `bin/rails db:prepare` then sets up each worktree's own database.

```bash
npm install -g worktree-compose
git worktree add -b feature ../myapp-feature
cd ../myapp-feature
wtc start --wait
wtc exec web bin/rails db:prepare
wtc list
```

Without a global install, `npx worktree-compose start --wait` does the same.

## A typical Rails compose.yaml

Most Rails apps in Docker look roughly like this: Postgres, the app, and a named volume for the data.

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
  web:
    build: .
    command: bin/rails server -b 0.0.0.0
    environment:
      DATABASE_URL: postgres://postgres:postgres@db:5432/myapp_development
    ports:
      - "3000:3000"
    volumes:
      - .:/rails
    depends_on:
      - db
volumes:
  pgdata:
```

## What collides between worktrees

Check out a second branch with `git worktree add` and run `docker compose up` there, and the two stacks fight:

- **Ports.** Both publish `5432:5432` and `3000:3000`. The second stack fails with `Bind for 0.0.0.0:5432 failed: port is already allocated`.
- **The database.** The common workaround is to stop the second Postgres and point both worktrees at the first. Then a migration on one branch changes the schema the other branch runs against, and `db/schema.rb` churns in both.
- **Untracked files.** `.env` and `config/master.key` are gitignored, so the new worktree starts without them, and Rails can't read its credentials.

## How worktree-compose fixes it

`wtc start` in the worktree runs the stack as its own Compose project (`myapp-wt-1-feature`), so containers, networks and the `pgdata` volume are separate. Each worktree gets a database of its own.

The hardcoded ports are remapped at runtime through an override `wtc` generates, so `compose.yaml` stays as it is (this needs Docker Compose 2.24.4 or newer). Worktree 1 gets:

| Service | Main checkout | Worktree 1 | Worktree 2 |
|---|---|---|---|
| db | 5432 | 25433 | 25434 |
| web | 3000 | 23001 | 23002 |

Inside the stack nothing changes. `DATABASE_URL` points at `db:5432`, and `db` resolves to the worktree's own Postgres on its own network. Only the host side moves.

If you run Rails on the host instead, with Postgres in Compose, keep the URL in `.env`:

```bash
DATABASE_URL=postgres://postgres:postgres@localhost:5432/myapp_development
```

`wtc` copies `.env` from the main checkout on every start and rewrites `localhost:5432` to the worktree's port, here `localhost:25433`. Rails uses `DATABASE_URL` when it is set, so `bin/rails server` in the worktree talks to the worktree's database.

## Rails notes

- **Set up the database.** A new worktree stack starts with an empty volume. `wtc exec web bin/rails db:prepare` creates the database, loads the schema and seeds it when it doesn't exist yet, and does nothing when it does. `wtc exec` runs in this worktree's `web` container, never the main checkout's.
- **Start with the main checkout's data.** To skip the empty database, seed the volume: `wtc start --seed`, or `{ "seedVolumes": ["pgdata"] }` in `.wtcrc.json`. The first start copies the main checkout stack's `pgdata` into the worktree's. After that the two are independent.
- **Credentials.** `wtc` copies untracked files the compose file mounts or reads, but `config/master.key` sits inside the `.` mount, which is the worktree itself. List it in a `.worktreeinclude` file at the root of the main checkout (gitignore syntax), and `wtc` copies it into each worktree that lacks it.
- **Other commands.** `wtc exec web bin/rails console`, `wtc exec web bin/rails test`, and `wtc logs web -f` all act on the worktree's stack.
- **After a Gemfile or Dockerfile change** on the branch, `wtc restart` rebuilds and recreates what changed. Each worktree builds from its own branch's Dockerfile.

## Cleaning up

`wtc stop` stops the containers and keeps the data. `wtc down` inside the worktree removes that one stack and its volumes, so the database goes with it. `wtc clean` tears down every worktree's stack, deletes their volumes, and removes worktrees that hold no work.

## FAQ

### Does each Rails worktree get its own database?

Yes. Each worktree's stack is its own Compose project with its own `pgdata` volume, so migrations on one branch never touch another branch's schema.

### Do I have to change compose.yaml or database.yml?

No. Hardcoded host ports are remapped at runtime with Docker Compose 2.24.4 or newer, and inside the stack `db:5432` already points at the right container. With an older Compose, write the host ports as `"${DB_PORT:-5432}:5432"`.

### Why does bin/rails db:migrate in my worktree hit the wrong database?

If you run `docker exec` with a container name copied from a script, you reach the main checkout's container, because worktree containers are named after their project. Use `wtc exec web bin/rails db:migrate` instead.
