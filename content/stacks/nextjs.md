---
title: "Next.js with git worktrees: a port and database per worktree"
description: Run Next.js dev servers and Postgres in several git worktrees at once, without fighting over port 3000 or one database. Works with Prisma and Drizzle.
nav: Next.js
order: 4
updated: 2026-12-19
---
To run Next.js in several git worktrees at once, each worktree needs its own dev server port and its own database; [worktree-compose](/) (`wtc`) gives each worktree its own Postgres stack and a per-worktree `PORT` for the dev server you run on the host.

```bash
npm install -g worktree-compose
git worktree add -b feature ../web-feature
cd ../web-feature
npm install                     # node_modules is per worktree
wtc start --wait                # this worktree's Postgres
npx next dev -p "$(grep '^PORT=' .env | cut -d= -f2)"
```

Without a global install, `npx worktree-compose start --wait` does the same.

## The usual setup

Most Next.js apps run the dev server on the host and keep the database in Compose:

```yaml
# compose.yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: app
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
```

```bash
# .env (gitignored)
DATABASE_URL=postgresql://app:app@localhost:5432/app
```

Prisma and Drizzle both read `DATABASE_URL`.

## What collides between worktrees

- **Port 3000.** `next dev` defaults to 3000. The second worktree's dev server can't bind it (`EADDRINUSE`), or you start it on 3001 by hand and lose track of which tab is which branch.
- **Port 5432.** The second `docker compose up` fails with `port is already allocated`.
- **The database.** With one Postgres for every worktree, `prisma migrate dev` on one branch changes the schema the others run on.
- **`.env`.** It is gitignored, so a new worktree has none and Prisma can't find `DATABASE_URL`.

## How worktree-compose fixes it

`wtc start` runs the worktree's Postgres as its own Compose project with its own `pgdata` volume. The hardcoded `5432:5432` is remapped at runtime (Docker Compose 2.24.4 or newer), so `compose.yaml` stays as it is. Worktree 1's Postgres listens on 25433.

It also copies `.env` from the main checkout and rewrites `localhost:5432` to the worktree's port:

```bash
DATABASE_URL=postgresql://app:app@localhost:25433/app
```

So `npx prisma migrate dev` in worktree 1 migrates worktree 1's database.

## A PORT per worktree for next dev

The dev server runs outside Compose, so tell `wtc` about its port in `.wtcrc.json` at the root of the main checkout:

```json
{ "ports": { "PORT": 3000 } }
```

Each worktree gets its own `PORT`, allocated and kept like a Compose port, written to its `.env` and shown by `wtc list`. Worktree 1 gets 23001, worktree 2 gets 23002.

One catch: Next.js does not read `PORT` from `.env`. Its docs say `PORT` cannot be set there, because the HTTP server starts before env files load. Pass it on the command line instead, with `-p` or as a real environment variable:

```bash
npx next dev -p "$(grep '^PORT=' .env | cut -d= -f2)"
```

You can put that in a `dev:wt` script in `package.json`. For values that should follow the port, such as an auth callback URL, add an override: `{ "envOverrides": { "NEXTAUTH_URL": "http://localhost:${PORT}" } }`.

## Running Next.js in Compose instead

If the app runs in Compose too, add it as a service with `"3000:3000"` or `"${WEB_PORT:-3000}:3000"`. `wtc` gives it a host port per worktree (23001 in worktree 1), and inside the stack it reaches Postgres at `db:5432`. `wtc list` shows the worktree's URL. Run commands in it with `wtc exec web npx prisma migrate dev`.

## Notes

- **Start with the main checkout's data.** `wtc start --seed` copies the main checkout stack's `pgdata` volume into the worktree's on its first start.
- **Commit `.env.example`.** When main has no `.env`, `wtc` falls back to `.env.example`.
- **Committed `.env.development`?** `wtc` never writes a file git tracks. It puts the rewritten values in `.env.development.local`, which Next.js loads on top.

## FAQ

### Why does my second Next.js worktree say port 3000 is in use?

The first worktree's `next dev` holds it. Give each worktree its own `PORT` through the `ports` config and pass it with `next dev -p`.

### Can I set PORT in .env for next dev?

No. Next.js reads `PORT` from the real environment or `-p`, not from `.env`. `wtc` writes the value to `.env` so you can read it from there.

### Does each worktree get its own Prisma database?

Yes. Each worktree's Postgres is its own Compose project with its own volume, and `DATABASE_URL` in its `.env` points at it.
