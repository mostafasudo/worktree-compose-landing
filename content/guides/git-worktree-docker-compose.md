---
title: How to run Docker Compose in several git worktrees at once
description: Two git worktrees of one Compose project collide on ports, container names and the database. Give each its own Compose project and ports, with one command.
nav: Docker Compose in git worktrees
order: 1
updated: 2026-12-19
---
To run Docker Compose in several git worktrees at once, each worktree needs its own Compose project name and its own host ports; [worktree-compose](/) (`wtc`) sets both for you from the compose file you already have, so `wtc start` in a second worktree brings up a full second stack next to the first.

```bash
npm install -g worktree-compose
git worktree add -b feature ../myapp-feature
cd ../myapp-feature
wtc start --wait   # its own ports, containers, networks and volumes
wtc list           # every stack with its URL and ports
```

Without a global install, `npx worktree-compose start --wait` does the same.

## Why two worktrees collide

A [git worktree](https://git-scm.com/docs/git-worktree) gives a branch its own directory, so two branches can be checked out at once. It does nothing for what runs next to the code. When the second worktree runs `docker compose up`, four things go wrong:

- **Host ports.** Both stacks publish `5432:5432` or `3000:3000`. The second one fails with `Bind for 0.0.0.0:5432 failed: port is already allocated`. See [port is already allocated across worktrees](/guides/port-is-already-allocated).
- **Container names.** A fixed `container_name: db` is the same in every checkout, so the second `up` fails with `Conflict. The container name "/db" is already in use`. See [container name conflicts](/guides/container-name-already-in-use).
- **The database.** When the second stack can't start, the usual workaround is to point every worktree at the main checkout's Postgres on `localhost:5432`, and then the branches run each other's migrations. A top-level `name:` in the compose file, a `COMPOSE_PROJECT_NAME` in a copied `.env`, or a volume with a fixed `name:` go further: they make two worktrees one Compose project, or one volume. See [one database per worktree](/guides/database-per-git-worktree).
- **Untracked files.** `.env`, local certificates and other gitignored files stay in the main checkout, so the new worktree starts without them. See [.env files in git worktrees](/guides/env-files-in-git-worktrees).

## Doing it by hand

Compose isolates a stack by project name, so the manual fix is a different project name and different host ports per worktree:

```yaml
# compose.yaml: host ports read from variables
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
# in the second worktree
cp ../myapp/.env .env
cat >> .env <<'ENV'
COMPOSE_PROJECT_NAME=myapp-feature
DB_PORT=5433
WEB_PORT=3001
ENV
docker compose up -d --build
```

That works, and it is how most teams start. It also means editing the compose file once, picking free ports for every worktree, keeping track of which worktree owns which ports, fixing `localhost:5432` in `DATABASE_URL`, removing every `container_name`, and tearing each stack down yourself. [COMPOSE_PROJECT_NAME per worktree](/guides/compose-project-name-per-worktree) covers the details.

## With worktree-compose

`wtc start` does the manual steps for each worktree, without editing the compose file:

- picks free host ports for every published port and keeps them across restarts (`20000 + default port + worktree index`, moved up when taken);
- runs the stack as its own Compose project, `myapp-wt-1-feature`, so containers, networks and volumes are separate;
- remaps hardcoded host ports, `container_name` and pinned subnets at runtime through a generated override (Docker Compose 2.24.4 or newer);
- copies `.env` and the other untracked files the stack reads from the main checkout, and points `localhost:<port>` values at the worktree's ports;
- writes `COMPOSE_PROJECT_NAME` into the worktree's `.env`, so a plain `docker compose ps` there reaches the right stack.

`wtc list` then shows every stack:

| Index | Branch | Status | URL | Ports |
|---|---|---|---|---|
| - | main | - | - | postgres:5434 backend:8000 frontend:5173 |
| 1 | feature-auth | up | http://localhost:25174 | POSTGRES_PORT=25435 BACKEND_PORT=28001 FRONTEND_PORT=25174 |
| 2 | fix-billing | up | http://localhost:25175 | POSTGRES_PORT=25436 BACKEND_PORT=28002 FRONTEND_PORT=25175 |

When a branch is done, `wtc promote feature-auth` copies its changes into your current checkout, `wtc down` removes one stack and its data, and `wtc clean` removes every worktree stack and the worktrees that hold no work.

## FAQ

### Can two git worktrees run docker compose at the same time?

Yes, as long as each runs as its own Compose project with its own host ports. Compose keys containers, networks and volumes on the project name, and the host only lets one process bind a port. worktree-compose gives every worktree both.

### Does worktree-compose change my docker-compose.yml?

No. It reads the compose file and never writes a file git tracks. Hardcoded ports and container names are remapped through an override it generates in `.git/wtc/compose/`, outside your working tree.

### Does it work with Podman or OrbStack?

Yes. It picks `docker compose`, `podman compose`, `docker-compose` or `podman-compose`, and works with Docker Desktop, Docker Engine, OrbStack, Colima, Kiri and Podman.

### What does it need?

Node.js 20 or newer, Git 2.17 or newer, and Docker with Compose v2 or Podman. Remapping hardcoded ports and container names needs Docker Compose 2.24.4 or newer; with an older engine, write host ports as `${VAR:-default}`.
