---
title: Docker Compose "port is already allocated" in git worktrees
description: Why a second git worktree fails with "Bind for 0.0.0.0:5432 failed: port is already allocated", how to tell it from other causes, and how to fix it.
nav: Port is already allocated
order: 2
updated: 2026-12-19
---
When `docker compose up` in a second git worktree fails with "port is already allocated", the first worktree's stack already publishes that host port, and the fix is a different host port per worktree, which [worktree-compose](/) (`wtc`) picks and keeps for you.

```bash
npm install -g worktree-compose
cd ../myapp-feature        # the second worktree
wtc start --wait           # free host ports for every published port
wtc list                   # which worktree got which ports
```

Without a global install, run `npx worktree-compose start --wait`.

## The error

```text
Error response from daemon: driver failed programming external connectivity on endpoint myapp-feature-db-1: Bind for 0.0.0.0:5432 failed: port is already allocated
```

A git worktree is a second copy of the same branch layout, so it also has the same compose file. If that file says `"5432:5432"`, every worktree asks the host for port 5432. The host gives a port to one process only. The first stack wins and the second one stops at the bind.

## Is it the worktree, or something else?

The same message shows up for reasons that have nothing to do with worktrees. Check these before you change anything:

- **A stale container.** A container from an earlier run, or from another project, still publishes the port. `docker ps --filter publish=5432` shows it. Stop it.
- **Two Docker daemons.** Docker Desktop and Docker Engine (or an old daemon) running side by side can both hold ports. Quitting one usually clears it.
- **Another process on the host.** A Postgres installed with Homebrew or apt listens on 5432 too. Docker usually reports that one as `address already in use`. `lsof -i :5432` names the process.
- **Another worktree of your repo.** Run `docker ps` and look at the container names. If the port belongs to a container named after the main checkout's directory (`myapp-db-1`), it is the worktree case.

worktree-compose only fixes the last one. It gives each worktree's stack its own host ports. It does not clean up stale containers or fix a confused Docker install. It does steer around them: when a port it would pick is held by a running container or by any process listening on the host, it moves to the next free port.

## The manual fix

Make the host port a variable with the old value as the default, then give each worktree its own value in its `.env`:

```yaml
# compose.yaml
services:
  db:
    image: postgres:17
    ports:
      - "${DB_PORT:-5432}:5432"
```

```bash
# in the second worktree
cat >> .env <<'ENV'
COMPOSE_PROJECT_NAME=myapp-feature
DB_PORT=5433
ENV
docker compose up -d
```

The main checkout keeps 5432 because the variable is unset there. Every new worktree needs its own number, and you have to remember which worktree owns which. Set a project name as well, or the two worktrees may end up as one Compose project (see [COMPOSE_PROJECT_NAME per worktree](/guides/compose-project-name-per-worktree)).

Then fix whatever points at the old port. A `DATABASE_URL=postgresql://app:app@localhost:5432/app` in the worktree's `.env` still reaches the main checkout's database, which is how branches end up sharing one. Containers that talk to each other inside the stack use `db:5432` and need no change.

## The worktree-compose fix

`wtc start` does the same thing without editing the compose file:

- every published port gets a host port from `20000 + default port + worktree index`, so worktree 1 gets 25433 for 5432 and 23001 for 3000;
- a port that is taken moves up to the next free one, and the stack keeps its ports across restarts;
- a variable port like `${DB_PORT:-5432}` is set in the worktree's env file;
- a hardcoded `"5432:5432"` is remapped at runtime through an override in `.git/wtc/compose/`, which needs Docker Compose 2.24.4 or newer (the variable is then named `WTC_DB_PORT`);
- `localhost:5432` values in the copied `.env`, such as `DATABASE_URL`, are rewritten to the worktree's port.

`wtc start` says what it remapped. With an older Compose, it warns instead and tells you to write the port as `"${DB_PORT:-5432}:5432"`.

`wtc doctor` lists which ports are isolated and why a hardcoded one is not. Host port ranges (`"8000-8010:8000-8010"`) and `network_mode: host` are not remapped: every stack still binds the same ports.

## When the error names a wtc port

The worktree-compose troubleshooting docs cover this one: `Bind for 0.0.0.0:25435 failed: port is already allocated`. `wtc start` moves a taken port before it starts the stack, so this means something took the port in between, or two services in the compose file publish the same host port. Run `wtc start` again.

If you run `docker compose` yourself with a custom env file such as `.env.development`, Compose did not read the worktree's ports, because it only reads `.env` on its own. Use `wtc compose` instead, or pass `--env-file .env.development`.

## FAQ

### Why does docker say port is already allocated when nothing is running?

Usually something is holding the port, just not where you look: a container from another project, a second Docker daemon, or a stack in another worktree. `docker ps` and `lsof -i :<port>` find most of them.

### Can I just use different ports for each git worktree?

Yes. Write the host port as `${VAR:-default}` and set a different value in each worktree's `.env`. worktree-compose automates that, including hardcoded ports.

### Does worktree-compose free a port held by another container?

No. It never stops containers it did not start. It picks a different free port for the worktree's stack instead.

### Do I need to change my compose file?

No. With Docker Compose 2.24.4 or newer, hardcoded host ports are remapped at runtime and the file stays as it is. With an older Compose, write them as `${VAR:-default}`.
