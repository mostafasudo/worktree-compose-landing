---
title: Gemini CLI worktrees with Docker Compose
description: Gemini CLI's experimental --worktree flag isolates files, not ports or databases. Give each Gemini worktree its own Docker Compose stack with one command.
nav: Gemini CLI
order: 5
updated: 2026-12-19
---
To give each Gemini CLI worktree its own Docker Compose stack, run `wtc start` from [worktree-compose](/) inside the worktree, or install the worktree-compose extension so Gemini can start the stack itself with the `wtc_start` MCP tool; Gemini CLI has no setup hook for worktrees, so one of the two has to do it.

```bash
gemini extensions install https://github.com/mostafasudo/worktree-compose
gemini --worktree feature-search        # needs experimental.worktrees; creates .gemini/worktrees/feature-search
# then ask Gemini to start the stack, or in another terminal:
cd .gemini/worktrees/feature-search && npx worktree-compose start --wait
```

## How Gemini CLI creates worktrees

Worktrees in Gemini CLI are experimental. The [git worktrees docs](https://geminicli.com/docs/cli/git-worktrees) call it "an experimental feature currently under active development". Turn it on in `/settings` (Enable Git Worktrees) or in `settings.json`:

```json
{
  "experimental": {
    "worktrees": true
  }
}
```

Then `gemini --worktree <name>` (or `-w`) starts the CLI in a new worktree under `.gemini/worktrees/`. Without a name, Gemini generates one. When you exit with `/quit` or Ctrl+C, the worktree stays, with its changes, and Gemini never deletes it for you.

The docs tell you to initialize the environment in each new worktree yourself: install dependencies, set up virtual environments, run the build. They don't mention `.env` files, ports or Docker. That is where two sessions trip over each other: both run `docker compose up`, and the second fails with `port is already allocated` or shares the first one's database. See [port is already allocated](/guides/port-is-already-allocated).

## What wtc start does in the worktree

- picks free host ports for every published port and keeps them across restarts: in worktree 1, Postgres on 5432 gets 25433 and a web service on 3000 gets 23001;
- runs the stack as its own Compose project, so containers, networks and volumes are separate;
- remaps hardcoded host ports and `container_name` at runtime, leaving your compose file as it is (Docker Compose 2.24.4 or newer);
- copies `.env` and other untracked files the stack reads from the main checkout, and points `localhost:<port>` values at the worktree's ports.

That also covers `.env`, which the Gemini docs leave to you. For other gitignored files the app needs, list them in a `.worktreeinclude` at the repository root and wtc copies them from the main checkout where the worktree has none.

## The extension: MCP server and agent skill

The worktree-compose extension adds the MCP server and the agent skill in one step and runs the server through `npx`, so it needs no global install:

```bash
gemini extensions install https://github.com/mostafasudo/worktree-compose
gemini extensions update worktree-compose   # after a new release, then restart Gemini
```

The skill teaches the agent the worktree loop and the rules that prevent mistakes, such as using `wtc exec` rather than `docker exec <name>`, and `down` rather than `clean`.

## What the agent does

Started inside a worktree, the server's tools act on that worktree's stack:

1. `wtc_start` brings it up and returns when it is healthy, with its ports.
2. `wtc_list` gives the URL and per-service state.
3. `wtc_exec` runs tests or migrations in a container.
4. `wtc_logs` shows why a service failed.
5. `wtc_down` removes the stack and its volumes.

A prompt like "start the stack for this worktree and run the tests" is enough for the agent to call `wtc_start` and then `wtc_exec`.

## Removing a Gemini worktree

Since Gemini keeps every worktree, cleanup is yours. Remove the stack first, then the worktree:

```bash
cd .gemini/worktrees/feature-search
npx worktree-compose down            # this stack and its volumes only
cd -
git worktree remove .gemini/worktrees/feature-search
```

If you removed worktrees before their stacks, `npx worktree-compose prune` from the main checkout tears down the stacks whose worktree is gone. Don't use `wtc clean` for one worktree: it removes every worktree's stack and data.

## Without --worktree

The flag is optional. A worktree made with git works the same way:

```bash
git worktree add -b feature-search ../myapp-feature-search
cd ../myapp-feature-search
npx worktree-compose start --wait
gemini
```

## FAQ

### Does Gemini CLI's --worktree isolate Docker ports?

No. It gives the session its own files and branch. Containers, ports and databases come from the same compose file in every worktree until each runs as its own Compose project with its own ports.

### Is there a Gemini CLI hook to run wtc when a worktree is created?

The worktrees docs describe none. Run `wtc start` yourself, or let the agent call `wtc_start` through the extension.

### Do I need Node.js for the extension?

Yes. worktree-compose needs Node.js 20 or newer, Git 2.17 or newer, and Docker with Compose v2 or Podman.
