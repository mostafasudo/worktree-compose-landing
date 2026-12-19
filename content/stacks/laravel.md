---
title: "Laravel Sail with git worktrees: a database per worktree"
description: Run Laravel Sail in several git worktrees at once, each with its own ports, containers and MySQL or Postgres database, from Sail's own compose.yaml.
nav: Laravel Sail
order: 3
updated: 2026-12-19
---
To run Laravel Sail in several git worktrees at once, each worktree needs its own Compose project, its own `APP_PORT` and `FORWARD_DB_PORT`, and its own database volume; [worktree-compose](/) (`wtc`) sets all of them from the `compose.yaml` that `sail:install` wrote.

```bash
npm install -g worktree-compose
git worktree add -b feature ../shop-feature
cd ../shop-feature
composer install                        # vendor/ is not in git; Sail builds from it
wtc start --wait
wtc exec laravel.test php artisan migrate
wtc list
```

Without a global install, `npx worktree-compose start --wait` does the same.

## Sail's compose.yaml

`php artisan sail:install` publishes a `compose.yaml` to the root of your app. The parts that matter for worktrees look like this (from Sail's stubs, with MySQL):

```yaml
services:
  laravel.test:
    build:
      context: ./vendor/laravel/sail/runtimes/8.4
    image: sail-8.4/app
    ports:
      - '${APP_PORT:-80}:80'
      - '${VITE_PORT:-5173}:${VITE_PORT:-5173}'
    volumes:
      - '.:/var/www/html'
  mysql:
    image: 'mysql:8.4'
    ports:
      - '${FORWARD_DB_PORT:-3306}:3306'
    volumes:
      - 'sail-mysql:/var/lib/mysql'
volumes:
  sail-mysql:
```

With Postgres, the `pgsql` service publishes `'${FORWARD_DB_PORT:-5432}:5432'` and keeps its data in the `sail-pgsql` volume.

## What collides between worktrees

- **Ports.** Every checkout publishes port 80, 5173 and 3306, so `sail up` in a second worktree fails with `port is already allocated`.
- **The database.** Sharing one MySQL between branches means `php artisan migrate` on one branch changes the tables another branch runs on.
- **Untracked files.** `.env` and `vendor/` are gitignored. Without `vendor/`, the build context `./vendor/laravel/sail/runtimes/...` doesn't exist in the new worktree.

## How worktree-compose fixes it

Sail already writes every host port as a variable, so `wtc` only has to set them. It runs each worktree as its own Compose project, so `sail-mysql` becomes a separate volume per worktree, and it writes the ports into the worktree's `.env`:

| Variable | Main checkout | Worktree 1 | Worktree 2 |
|---|---|---|---|
| APP_PORT | 80 | 20081 | 20082 |
| VITE_PORT | 5173 | 25174 | 25175 |
| FORWARD_DB_PORT (MySQL) | 3306 | 23307 | 23308 |
| FORWARD_DB_PORT (Postgres) | 5432 | 25433 | 25434 |

Worktree 1's app is at `http://localhost:20081`, and a GUI client reaches its database on port 23307.

Inside the stack nothing changes. Sail's `.env` uses `DB_HOST=mysql` and `DB_PORT=3306`, and `mysql` is the worktree's own container on the worktree's own network.

## Laravel notes

- **vendor/ first.** Sail's image is built from files under `vendor/laravel/sail`, so run `composer install` in the new worktree before the first `wtc start`.
- **WWWUSER and WWWGROUP.** The `sail` script exports these from your user and group IDs before it calls Compose. `wtc start` calls Compose directly, so put them in the main checkout's `.env` (the output of `id -u` and `id -g`, for example `WWWUSER=1000` and `WWWGROUP=1000`). `wtc` copies that `.env` into every worktree.
- **APP_URL.** The default `APP_URL=http://localhost` has no port, so `wtc` leaves it alone. To have links and redirects use the worktree's port, add an override to `.wtcrc.json`: `{ "envOverrides": { "APP_URL": "http://localhost:${APP_PORT}" } }`.
- **Artisan.** `wtc exec laravel.test php artisan migrate`, `... php artisan test`, `... php artisan tinker` run in this worktree's container. Because `wtc` writes `COMPOSE_PROJECT_NAME` into the worktree's `.env`, `vendor/bin/sail artisan migrate` run from the worktree's root reaches the worktree's stack too.
- **Vite.** Sail maps `VITE_PORT` on both sides of the port, so in a worktree the container side moves too. If you run `npm run dev` inside the container, make sure Vite listens on `VITE_PORT` (its `server.port` setting in `vite.config.js`).
- **Start with real data.** `wtc start --seed` copies the main checkout stack's `sail-mysql` (or `sail-pgsql`) volume into the worktree's on its first start. Without it, MySQL starts empty and `migrate --seed` fills it.

## laravel-worktree, a Laravel-only alternative

[laravel-worktree](https://github.com/deskhq/laravel-worktree) (by deskhq, MIT) solves the same problem from inside Laravel. It needs PHP 8.4 and Laravel 11 to 13, and works with or without Sail. It creates the worktree itself, gives it a slot of 10 host ports starting at 20000, runs it as a Compose project named `wt-<repo>-<slug>`, and handles `vendor/` and `node_modules/` per worktree. It generates the worktree's `.env` once from main and then keeps your edits, where `wtc` copies `.env` fresh from main on every start. Its optional config lives in `config/worktree.php`.

Pick laravel-worktree if your projects are all Laravel and you want one Composer package that creates the worktree, installs dependencies and boots Sail. Pick `wtc` if you also run non-Laravel stacks, want no config in the app, or want its MCP server and `promote` command.

## FAQ

### Can two Laravel Sail projects run at the same time?

Yes, as long as each has its own ports and Compose project. `wtc` gives every worktree both; for two different apps, set different `APP_PORT` and `FORWARD_DB_PORT` values yourself.

### Do I have to change Sail's compose.yaml?

No. Sail already uses `${APP_PORT:-80}` and `${FORWARD_DB_PORT:-3306}`, which `wtc` sets per worktree.

### Why does my worktree's build fail on a missing runtimes directory?

`vendor/` is not in git, and Sail builds from `vendor/laravel/sail/runtimes`. Run `composer install` in the worktree, then `wtc start` again.
