---
title: COMPOSE_PROJECT_NAME per git worktree
description: How the Docker Compose project name isolates a worktree's stack, why it isn't enough on its own, and how worktree-compose sets a stable one per worktree.
nav: COMPOSE_PROJECT_NAME per worktree
order: 6
updated: 2026-12-19
---
Each git worktree needs its own `COMPOSE_PROJECT_NAME` so its containers, networks and volumes don't replace another worktree's, plus its own host ports; [worktree-compose](/) (`wtc`) sets both, as a stable `{repo}-wt-{index}-{branch}` name written to the worktree's `.env`.

```bash
npm install -g worktree-compose
cd ../myapp-feature-auth
wtc start --wait          # project myapp-wt-1-feature-auth
grep COMPOSE_PROJECT_NAME .env
docker compose ps         # plain compose in the worktree finds the same stack
```

Without a global install, run `npx worktree-compose start --wait`.

## What the project name controls

Compose groups everything it creates under a project name. Containers are named `<project>-<service>-1`, the default network `<project>_default`, a volume `<project>_<volume>`. `docker compose up` in a directory with the same project name finds the existing containers and recreates them. That is the "I bring one up and the other one gets replaced" problem.

[Docker's docs](https://docs.docker.com/compose/how-tos/project-name/) give this order, highest first:

1. the `-p` flag;
2. the `COMPOSE_PROJECT_NAME` environment variable, which Compose also reads from `.env`;
3. the top-level `name:` in the compose file;
4. the name of the directory that holds the compose file.

Names may only contain lowercase letters, digits, dashes and underscores.

## Why worktrees collide anyway

The default is the directory name, and worktrees live in different directories, so two worktrees often get different projects for free. They stop being different when:

- the compose file sets `name: myapp`, so every checkout is one project;
- `.env` sets `COMPOSE_PROJECT_NAME=myapp` and you copied it into the worktree;
- two worktrees end up in directories with the same name in different places.

Then `docker compose up` in the second worktree takes over the first one's containers.

## Why the project name isn't enough

A different project name fixes containers, networks and volumes. It does not fix:

- **host ports**: both projects still publish `5432:5432`, and the second fails with `port is already allocated` ([fix](/guides/port-is-already-allocated));
- **`container_name`**: a fixed name skips the project prefix ([fix](/guides/container-name-already-in-use));
- **volumes or networks with a fixed `name:`**, or `external: true`: every project shares them;
- **host directory bind mounts** such as `/data/pg:/var/lib/postgresql/data`: every project mounts the same directory;
- **`localhost:5432`** in the worktree's `DATABASE_URL`: the app still talks to the main checkout's database.

The manual version is a project name and a set of ports per worktree:

```bash
cat >> .env <<'ENV'
COMPOSE_PROJECT_NAME=myapp-feature-auth
DB_PORT=5433
WEB_PORT=3001
ENV
docker compose up -d
```

This needs `"${DB_PORT:-5432}:5432"` in the compose file, a fixed list of who owns which port, and teardown by hand.

## How worktree-compose names projects

Each worktree's stack runs as the project `{repo}-wt-{index}-{branch}`, lowercased, with anything other than `a-z`, `0-9` and `-` turned into `-`: `myapp-wt-1-feature-auth`. `{repo}` is the main checkout's directory name, so it is the same from every worktree.

- **The index is stable.** It is recorded in `.git/wtc/state.json` the first time `wtc` acts on the worktree. Removing another worktree never renumbers this one.
- **Renaming the branch keeps the project name**, and `git worktree move` keeps the index, ports and project.
- **`-p` on every call.** `wtc` passes `-p <project>` to every compose command and exports `COMPOSE_PROJECT_NAME` and the ports into compose's environment, so a `name:` in the compose file doesn't merge the stacks.
- **Written to `.env`.** `COMPOSE_PROJECT_NAME=<project>` goes into the worktree's root env file, plus `COMPOSE_FILE` when hardcoded settings are remapped. A copied `COMPOSE_PROJECT_NAME=myapp` is rewritten in place. So a plain `docker compose ps`, `logs` or `exec`, or a Makefile, run in the worktree reaches the same stack.

`${COMPOSE_PROJECT_NAME}` also works in `envOverrides`, for values that must differ per worktree:

```json
{
  "envOverrides": {
    "QUEUE_PREFIX": "${COMPOSE_PROJECT_NAME}-jobs"
  }
}
```

## The tracked .env and custom envFile caveat

Plain `docker compose` only finds the project name when it lands in an untracked `.env`.

- **The branch tracks `.env`.** `wtc` never writes a tracked file. It writes the values to `.env.local`, which Compose does not read, so plain `docker compose` in that worktree misses the stack. Use `wtc compose`, `wtc exec` and `wtc logs`, or pass `-p`.
- **You set a custom `envFile`** such as `.env.development`. Compose only reads `.env` on its own, so pass it: `docker compose --env-file .env.development ps`. Or pass `-p <project>`, which is enough for `ps`, `logs` and `exec`; `up` also needs `--env-file` (or run `wtc restart .`).

The project name is in `wtc list --json`:

```bash
wtc list . --json | jq -r '.[0].project'
docker compose -p myapp-wt-1-feature-auth logs db
```

`wtc compose <args>` works in every case, from any directory.

## FAQ

### How do I set COMPOSE_PROJECT_NAME for each git worktree?

Put a different `COMPOSE_PROJECT_NAME` in each worktree's `.env`, or pass `-p` every time. `wtc start` writes a stable one per worktree and keeps it across restarts and branch renames.

### Is docker compose -p enough to run two worktrees?

It separates containers, networks and volumes. You still need different host ports, no fixed `container_name`, no fixed volume names, and a `DATABASE_URL` that points at the right port.

### Does the top-level name: in compose.yaml break worktrees?

It gives every checkout the same project name when nothing overrides it. `wtc` passes `-p` and writes `COMPOSE_PROJECT_NAME`, which both take precedence.
