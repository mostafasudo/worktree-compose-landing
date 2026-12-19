---
title: ".env files in git worktrees: copy them automatically"
description: A new git worktree has no .env because gitignored files stay in the main checkout. Ways to copy them by hand or with a hook, and what worktree-compose does.
nav: .env files in worktrees
order: 5
updated: 2026-12-19
---
A new git worktree has no `.env` because git only checks out tracked files, so you copy it from the main checkout by hand, with a hook or a `.worktreeinclude` file, or let [worktree-compose](/) (`wtc`) copy and fix it on every start.

```bash
npm install -g worktree-compose
git worktree add -b feature ../myapp-feature
cd ../myapp-feature
wtc start --wait    # copies .env from main, points localhost ports at this worktree
```

Without a global install, run `npx worktree-compose start --wait`.

## Why .env doesn't come with git worktree add

`git worktree add` checks out what the branch tracks. Your `.env` is in `.gitignore` on purpose, so it stays in the main checkout's directory. The new worktree starts without it, and the app fails with something like `DATABASE_URL is not defined`. The same goes for `.env.local`, local certificates and any other ignored file the stack reads.

## Manual options

**Copy it yourself.** The simplest fix, and easy to forget:

```bash
cp ../myapp/.env ../myapp/.env.local ../myapp-feature/
```

**A post-checkout hook.** Git runs `post-checkout` after `git worktree add` (unless you pass `--no-checkout`), with an all-zero previous HEAD. Hooks live in `.git/hooks`, which every worktree of the repository shares:

```bash
#!/bin/sh
# .git/hooks/post-checkout  (chmod +x)
# Only on a fresh checkout: the previous HEAD is all zeros.
case "$1" in *[!0]*) exit 0 ;; esac
MAIN=$(git worktree list --porcelain | head -n 1 | cut -d' ' -f2-)
[ "$MAIN" = "$(pwd)" ] && exit 0
for f in .env .env.local; do
  if [ -f "$MAIN/$f" ] && [ ! -e "$f" ]; then cp "$MAIN/$f" "$f"; fi
done
```

See the [githooks documentation](https://git-scm.com/docs/githooks) for `post-checkout`. The hook is not committed, so each developer installs it.

**A `.worktreeinclude` file.** Some agent tools read a `.worktreeinclude` at the repository root, in gitignore syntax, and copy the ignored files that match into worktrees they create:

```text
.env
.env.local
config/secrets.json
```

- [Claude Code](https://code.claude.com/docs/en/worktrees) copies them into every worktree it creates with git, but not when a `WorktreeCreate` hook replaces worktree creation.
- [Codex](https://learn.chatgpt.com/docs/environments/git-worktrees) copies them into worktrees the desktop app manages, not into ones you create with `git worktree add`, and never over an existing file.
- [Conductor](https://www.conductor.build/docs/reference/scripts) suggests committing `.worktreeinclude` to share its Files to copy patterns.

All three copy the file as it is. None of them change the ports inside it, so a copied `DATABASE_URL=...@localhost:5432/app` still points at the main checkout's database.

## What worktree-compose does with env files

On every `wtc start` and `wtc restart`:

1. **The configured env file is copied fresh from main.** That is `.env` unless you set `envFile`. When main has none, `.env.example` is used; the root gets an empty file if neither exists.
2. **Other untracked `.env*` files are copied once.** `.env.local` and its siblings are copied when the worktree has none. After that they are yours.
3. **`localhost` ports follow the worktree.** A main-checkout host port after `localhost`, `127.0.0.1`, `0.0.0.0`, `[::1]`, `host.docker.internal` or `*.localhost` becomes the worktree's port. `wtc start` names the keys it changed. `rewriteEnvPorts: false` turns this off.
4. **Project name and ports are injected.** `COMPOSE_PROJECT_NAME`, every port variable and your `envOverrides` go into the configured env file. A key that exists is rewritten in place; new keys go in a marked block that is replaced on every run.

With a main `.env` of

```bash
POSTGRES_PORT=5434
DATABASE_URL=postgresql://app:app@localhost:5434/app
```

worktree 1 gets

```bash
POSTGRES_PORT=25435
DATABASE_URL=postgresql://app:app@localhost:25435/app

# --- wtc port overrides ---
COMPOSE_PROJECT_NAME=myapp-wt-1-feature-auth
BACKEND_PORT=28001
# --- end wtc ---
```

`wtc` also copies other untracked files the compose file reads (bind-mounted certificates, `env_file` entries, secrets and configs), and honors a `.worktreeinclude` at the root of the main checkout, so the same file works for your agent tool and for `wtc`.

## Tracked env files and git status

`wtc` never writes a file the branch tracks. If the branch commits `.env.development`, it stays exactly as the branch has it, and the changed values go to its `.local` sibling, `.env.development.local`, which dotenv loaders read on top. If your app doesn't read `.local` files, set `envFile` to an untracked file it does read.

Env files `wtc` writes that git neither tracks nor ignores are added to `.git/info/exclude`, the repository's local ignore file, so nothing new shows up in `git status`.

## The catch: edits in a worktree's .env

Because the configured env file is copied fresh from main on every start, **edits made only in a worktree's copy of it are lost on the next start**. Put lasting values in main's env file, or in `envOverrides` in `.wtcrc.json`:

```json
{
  "envOverrides": {
    "QUEUE_PREFIX": "${COMPOSE_PROJECT_NAME}-jobs"
  }
}
```

Other env files in the worktree, such as `.env.local`, keep your edits: `wtc` only corrects ports in the ones it copied. For monorepos with an env file per app, see `--env` and `--workspace` in the [docs](/docs/start).

## FAQ

### How do I copy .env to a new git worktree automatically?

Use a `post-checkout` hook, a `.worktreeinclude` file if your agent tool reads one, or `wtc start`, which copies it from the main checkout on every start and fixes the ports in it.

### Does .worktreeinclude work with plain git worktree add?

Not by itself. Git doesn't read it. Agent tools that support it apply it to worktrees they create, and worktree-compose applies it on `wtc start` in any worktree.

### Will worktree-compose overwrite my worktree's .env?

The configured env file, yes: it is copied fresh from main on every start, so keep lasting values in main or in `envOverrides`. Other `.env*` files are only copied when missing.

### Does it work with a committed .env?

Yes. It leaves the tracked file alone and writes its values to `.env.local`. Plain `docker compose` doesn't read that file, so use `wtc compose`, `wtc exec` and `wtc logs` in that worktree.
