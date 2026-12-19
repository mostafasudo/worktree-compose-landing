---
title: "Django with git worktrees: a database per worktree"
description: Run a Django project and its Postgres in several git worktrees side by side, each with its own ports, containers and database, from the compose file you have.
nav: Django
order: 2
updated: 2026-12-19
---
To run a Django project in several git worktrees at once, each worktree needs its own Compose project, host ports and Postgres volume; [worktree-compose](/) (`wtc`) sets all three from your existing compose file, and `python manage.py migrate` then builds each worktree's own database.

```bash
npm install -g worktree-compose
git worktree add -b feature ../mysite-feature
cd ../mysite-feature
wtc start --wait
wtc exec web python manage.py migrate
wtc list
```

Without a global install, `npx worktree-compose start --wait` does the same.

## A typical Django compose.yaml

```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_DB: mysite
      POSTGRES_USER: mysite
      POSTGRES_PASSWORD: mysite
    ports:
      - "${POSTGRES_PORT:-5432}:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
  web:
    build: .
    command: python manage.py runserver 0.0.0.0:8000
    environment:
      DB_HOST: db
      DB_PORT: "5432"
    ports:
      - "${WEB_PORT:-8000}:8000"
    volumes:
      - .:/app
    depends_on:
      - db
volumes:
  pgdata:
```

Django doesn't read a connection URL by itself. Its `DATABASES` setting takes `HOST` and `PORT` keys, and most projects fill them from environment variables in `settings.py` or with a package such as `dj-database-url`. Either way works here.

## What collides between worktrees

- **Ports.** Both checkouts publish 5432 and 8000. The second `docker compose up` fails with `port is already allocated`.
- **The database.** Pointing every worktree at one Postgres means one branch's migrations run against another branch's code. Django records applied migrations in the `django_migrations` table, so a migration from an unmerged branch stays recorded there after you switch away.
- **`.env`.** It is gitignored, so a new worktree has none, and settings that read it fail.

## How worktree-compose fixes it

`wtc start` runs each worktree's stack as its own Compose project, so containers, networks and the `pgdata` volume are separate. It sets the port variables per worktree and writes them into the worktree's `.env`:

| Variable | Main checkout | Worktree 1 | Worktree 2 |
|---|---|---|---|
| POSTGRES_PORT | 5432 | 25433 | 25434 |
| WEB_PORT | 8000 | 28001 | 28002 |

Your app is at `http://localhost:28001` in worktree 1. Hardcoded ports such as `"8000:8000"` work too: `wtc` remaps them at runtime with Docker Compose 2.24.4 or newer, without editing the file.

Inside the stack, `DB_HOST=db` and port 5432 stay right: `db` is the worktree's own Postgres on the worktree's own network.

## Running Django on the host

Many people run `manage.py runserver` on the host and only Postgres in Compose. Then `.env` holds something like:

```bash
DATABASE_URL=postgres://mysite:mysite@localhost:5432/mysite
```

`wtc` copies `.env` from the main checkout on every start and rewrites `localhost:5432` to the worktree's port (`localhost:25433` in worktree 1). Your settings read the new value, so `python manage.py migrate` on the host reaches the worktree's database. A bare `DB_PORT=5432` that the compose file doesn't use for the port is not rewritten; set it with `envOverrides` in `.wtcrc.json`, for example `"DB_PORT": "${POSTGRES_PORT}"`.

For the dev server port on the host, list it in `.wtcrc.json`:

```json
{ "ports": { "DJANGO_PORT": 8000 } }
```

Each worktree gets its own `DJANGO_PORT`, written to its `.env` and shown by `wtc list`. Run `python manage.py runserver` with that value.

## Django notes

- **Migrations.** `wtc exec web python manage.py migrate` runs in this worktree's `web` container. So do `createsuperuser`, `shell` and `test`.
- **Tests.** `manage.py test` creates a test database next to the dev one, inside the worktree's own Postgres, so two worktrees can run tests at once.
- **Start with real data.** `wtc start --seed`, or `{ "seedVolumes": ["pgdata"] }`, copies the main checkout stack's `pgdata` volume into the worktree's on its first start. After that they are independent.
- **Celery and Redis.** Add them to the compose file as usual; each worktree gets its own broker and workers. A worker that only needs to run sometimes can be left out with `wtc start --service web`.

## Cleaning up

`wtc stop` keeps the data. `wtc down` in the worktree removes that stack and its volumes. `wtc clean` removes every worktree's stack and volumes, and the worktrees that hold no work.

## FAQ

### Can two Django worktrees run migrate at the same time?

Yes. Each runs against its own Postgres in its own Compose project, so their `django_migrations` tables are separate.

### Does ALLOWED_HOSTS need the new port?

No. Django checks the host name, not the port, so `localhost` covers `localhost:28001`.

### Do I need to edit settings.py?

Not if it already reads the database settings from the environment or `.env`. If the host and port are hardcoded in `settings.py`, move them to environment variables first, since `wtc` only changes env files.
