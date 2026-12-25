---
title: Docker Compose per worktree in Claude Code
description: Claude Code's --worktree isolates file edits, not ports or the database. Start a Docker Compose stack per Claude Code worktree with a hook or the MCP server.
nav: Claude Code
order: 1
updated: 2026-12-19
---
To give each Claude Code worktree its own Docker Compose stack, run [worktree-compose](/) (`wtc start`) inside the worktree, either from a `SessionStart` hook that fires when a session opens in a linked worktree, or by letting Claude call the `wtc_start` MCP tool itself.

```bash
npm install -g worktree-compose
claude mcp add --scope user wtc -- wtc mcp   # Claude can now start, inspect and stop its stack
claude --worktree feature-auth               # new worktree in .claude/worktrees/feature-auth
# in that session Claude runs wtc_start, or you run:
cd .claude/worktrees/feature-auth && wtc start --wait
```

## What Claude Code does with worktrees

`claude --worktree <name>` (or `-w`) creates a worktree under `.claude/worktrees/<name>/` on a new branch named `worktree-<name>` and starts the session there. Subagents get their own worktree with `isolation: worktree` in their frontmatter. The [worktrees docs](https://code.claude.com/docs/en/worktrees) are clear about the scope: worktrees "isolate file edits", and a new worktree is a fresh checkout where you initialize the environment yourself.

So two sessions that both run `docker compose up` still fight over the same host ports, the same `container_name` and the same Postgres. The second one fails with `port is already allocated`, or quietly runs its migrations against the first session's database. See [port is already allocated](/guides/port-is-already-allocated) and [one database per worktree](/guides/database-per-git-worktree).

## .worktreeinclude: Claude Code and wtc read the same file

A `.worktreeinclude` at the repository root, in gitignore syntax, tells Claude Code which gitignored files to copy into each worktree it creates:

```text
.env
.env.local
config/secrets.json
```

worktree-compose reads the same file. On every start it copies matching untracked files from the main checkout where the worktree has none, so one list serves both tools. Claude Code's docs also warn that gitignored files such as `.env` don't count as work when a worktree is removed at exit. That matters less here: `wtc start` copies `.env` fresh from the main checkout and rewrites `localhost:5432` to the worktree's port, for example `localhost:25433` in worktree 1. See [.env files in git worktrees](/guides/env-files-in-git-worktrees).

## Start the stack automatically with a SessionStart hook

Claude Code runs `SessionStart` command hooks when a session starts. Two details from the [hooks reference](https://code.claude.com/docs/en/hooks) shape the script: the `cwd` field in the hook's JSON input is the worktree root, while `${CLAUDE_PROJECT_DIR}` stays at the directory you launched from. The script below reads `cwd`, and does nothing in the main checkout, where `wtc start` would start every worktree.

```bash
#!/usr/bin/env bash
# .claude/hooks/wtc-start.sh: start this worktree's stack, never from the main checkout
dir=$(jq -r '.cwd // empty' 2>/dev/null)
cd "${dir:-.}" || exit 0
cd "$(git rev-parse --show-toplevel)" || exit 0
[ "$(git rev-parse --git-dir)" = "$(git rev-parse --git-common-dir)" ] && exit 0
npx worktree-compose start --wait
```

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup",
        "hooks": [
          {
            "type": "command",
            "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/wtc-start.sh",
            "timeout": 600
          }
        ]
      }
    ]
  }
}
```

Put the JSON in `.claude/settings.json` and make the script executable. Command hooks time out after 600 seconds by default; the explicit `timeout` keeps that visible next to `--wait`. For `SessionStart`, Claude Code adds the hook's plain-text stdout to the session's context, so the table `wtc start` prints with the worktree's ports is the first thing Claude sees.

A `WorktreeCreate` hook is the other option, but it replaces Claude Code's git logic entirely: the hook must create the worktree itself and print its path, and `.worktreeinclude` is then not processed. `SessionStart` is simpler.

## Or let Claude manage the stack over MCP

The MCP server works without any hook, and it is the way to go for subagents in their own worktrees. Register it for every project, or install the plugin, which adds the MCP server and the agent skill and runs through `npx`, so no global install is needed:

```bash
claude mcp add --scope user wtc -- wtc mcp
# or
claude plugin marketplace add mostafasudo/worktree-compose
claude plugin install worktree-compose@worktree-compose
```

## What the agent does

Started inside a worktree, the server's tools act on that worktree's stack:

1. `wtc_start` brings the stack up and returns when it is healthy, with its ports.
2. `wtc_list` gives the URL and per-service state, for example `http://localhost:23001` for a web service on port 3000 in worktree 1.
3. `wtc_exec` runs tests or migrations in a container, such as `["bin/rails", "db:migrate"]`.
4. `wtc_logs` shows why a service failed.
5. `wtc_down` removes the stack and its volumes when the work is done.

`wtc_exec`, `wtc_stop`, `wtc_restart`, `wtc_down`, `wtc_clean`, `wtc_promote` and `wtc_prune` are marked destructive, so Claude Code can ask before running them. More in the [MCP docs](/docs/mcp) and [parallel AI coding agents](/guides/parallel-ai-coding-agents).

## When Claude Code removes the worktree

When you exit and Claude Code removes a clean worktree, the stack is still running. `wtc list` shows it as `(removed)`, and [`wtc prune`](/docs/prune) tears down the stacks of deleted worktrees. To end one stack while the worktree still exists, run `wtc down` inside it.

## FAQ

### Does Claude Code's --worktree isolate ports and databases?

No. It isolates files. Every worktree still reads the same compose file, so containers publish the same host ports and share the same database unless each worktree runs as its own Compose project with its own ports, which is what `wtc start` sets up.

### Do I still need .worktreeinclude if wtc copies .env?

For the stack, no: `wtc start` copies the env file and the untracked files the compose file mounts. Keep `.worktreeinclude` for files the app reads outside Docker; wtc copies those too.

### Will the hook start every worktree when I run claude in the main checkout?

Not with the guard above. It compares `git rev-parse --git-dir` with `--git-common-dir` at the checkout's root, and they are equal only in the main checkout.
