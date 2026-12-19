---
title: "Supabase with git worktrees: where worktree-compose fits"
description: Supabase in several git worktrees? The Supabase CLI has its own per-worktree mode; worktree-compose fits self-hosted Supabase and Postgres in Compose.
nav: Supabase
order: 6
updated: 2026-12-19
---
If you run Supabase with the Supabase CLI (`supabase start`), [worktree-compose](/) does not manage it, because the CLI starts its own containers rather than your compose file; use the CLI's own per-worktree support there, and use `wtc` when Supabase or Postgres runs from a Docker Compose file in your repository.

```bash
# Supabase CLI: its own per-worktree stacks (experimental, CLI v2.119.0+)
cd ../app-feature && supabase start

# Self-hosted Supabase or Postgres in your own compose file: wtc
cd ../app-feature && wtc start --wait
```

## Three setups, three answers

| How you run it | Does wtc apply? | What to use |
|---|---|---|
| Supabase CLI (`supabase start`, config in `supabase/config.toml`) | No | The CLI's experimental multi-project mode |
| Self-hosted Supabase from its `docker-compose.yml` | Yes | `wtc start` in each worktree |
| Plain Postgres in your app's compose file | Yes | `wtc start`; see [Postgres per worktree](/stacks/postgres) |

## Supabase CLI: use its own worktree support

The CLI runs Postgres, Auth, Storage and the rest in containers it creates itself. They don't come from a compose file in your repository, so `wtc` doesn't see them, can't give them ports, and won't tear them down.

The CLI now covers this case on its own. In October 2026 Supabase [announced](https://supabase.com/blog/local-supabase-project-per-agent-with-or-without-docker) that CLI v2.119.0 can run one local project per git worktree, behind an experimental flag. Each worktree gets its own Postgres, Storage and Edge Functions "on ports the CLI picks and remembers across restarts". To turn it on in an existing app, add `stack = true` under `[experimental]` in `supabase/config.toml` and remove fixed ports from that file, following Supabase's checklist. Agents should read their URLs and keys from `supabase start --output-format json` rather than assume the defaults. The post also describes a native runtime (`supabase start --runtime native`) that runs without Docker.

Since it is experimental, Supabase warns that its flags and output may change. Check their docs before moving a team over.

Where `wtc` can still help with a CLI setup: if your app has its own compose file for other services (Redis, a worker, a mail catcher), `wtc` isolates those per worktree, and the CLI handles Supabase.

## Self-hosted Supabase with Docker Compose

Supabase's [self-hosting guide](https://supabase.com/docs/guides/self-hosting/docker) has you copy its `docker/` directory into your project, copy `.env.example` to `.env`, and run `docker compose up`. That is a compose file `wtc` can run once per worktree. Things to know about it:

- **It sets `name: supabase` at the top.** On its own, that makes every checkout the same Compose project. `wtc` passes `-p` with the worktree's own project name on every call, which takes precedence over `name:`, and writes `COMPOSE_PROJECT_NAME` into the worktree's `.env`.
- **Its services have fixed `container_name` values** (`supabase-db`, `supabase-auth` and so on). `wtc` drops them at runtime through a generated override (Docker Compose 2.24.4 or newer) and keeps each old name as a network alias on the stack's own network, so services that call each other by those names still reach their own stack's copy.
- **Its ports are variables** set in `.env`, such as `POSTGRES_PORT` and the API gateway's port. Run `wtc doctor` in a worktree to see which ports it isolates, and check `wtc list` for the values each worktree got.
- **Postgres data is a bind mount**, `./volumes/db/data`, relative to the compose file. In a worktree it resolves inside the worktree's own directory, so each worktree gets its own database. `wtc` doesn't copy a database directory, so each starts fresh. It is not a Docker volume, so `wtc down` and `--seed` don't touch it.
- **It is a large stack.** A dozen or so services per worktree adds up. `wtc start --service <name>` starts one service and what it depends on, if a worktree only needs part of it.
- **URLs in `.env`.** `SUPABASE_PUBLIC_URL` and `API_EXTERNAL_URL` hold the base URL with its port. `wtc` rewrites a `localhost:<port>` value to the worktree's port when that port is one of the stack's published ports. Check the worktree's `.env` after the first start.

Self-hosted Supabase in every worktree works, but it is heavy. If you mainly need a database per branch, the CLI's own mode or a plain Postgres service is lighter.

## Plain Postgres instead of Supabase locally

Some teams use hosted Supabase in production and a plain `postgres` service in Compose for local work. That case is the simplest: `wtc start` gives each worktree its own Postgres, port and volume, and rewrites `DATABASE_URL` in `.env`. See [Postgres per worktree](/stacks/postgres).

## FAQ

### Can worktree-compose isolate supabase start?

No. `supabase start` creates its own containers outside any compose file in your repository. Use the Supabase CLI's experimental per-worktree mode for that.

### Can I self-host Supabase in every git worktree?

Yes, with its Docker Compose setup and `wtc start` in each worktree. Expect a dozen or so containers per worktree, and check `wtc doctor` for the ports it isolates.

### Where does each worktree's Supabase data live?

In the self-hosted setup, in `volumes/db/data` inside that worktree's directory, because the bind mount path is relative.
