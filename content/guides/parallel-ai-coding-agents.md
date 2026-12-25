---
title: Run parallel AI coding agents, each with its own stack
description: Run several Claude Code, Codex or Cursor agents at once: one git worktree per agent, one Docker Compose stack per worktree, compared side by side.
nav: Parallel AI coding agents
order: 7
updated: 2026-12-19
---
To run several AI coding agents in parallel, give each one its own git worktree and each worktree its own Docker Compose stack; [worktree-compose](/) (`wtc`) creates those stacks from your existing compose file and gives agents an MCP server to drive them.

```bash
npm install -g worktree-compose
git worktree add -b agent-1 ../myapp-agent-1
git worktree add -b agent-2 ../myapp-agent-2
git worktree add -b agent-3 ../myapp-agent-3
wtc start --wait    # from the main checkout: starts all three stacks
wtc list            # each stack's URL and ports
```

Without a global install, run `npx worktree-compose start --wait`.

## Why worktrees alone aren't enough

A git worktree gives each agent its own files and branch, so two agents don't overwrite each other's edits. It doesn't isolate what runs next to the code. Three agents in three worktrees still share one compose file, so they fight over port 3000 and 5432, collide on `container_name`, and run migrations against the same Postgres. An agent that hits `port is already allocated` may read it as a bug in its own code and start "fixing" it.

The fix is runtime isolation per worktree: its own host ports, containers, networks, volumes and `.env`. That's one Compose project per worktree. [Docker Compose in git worktrees](/guides/git-worktree-docker-compose) covers the details.

## The loop with three agents

Create the worktrees with git or with your agent tool (`claude --worktree agent-1` creates one under `.claude/worktrees/`). Then start the stacks. From the main checkout, `wtc start` starts every worktree; inside a worktree it starts only that one.

```bash
wtc start --wait
wtc list
```

`wtc list` shows each stack's URL. With a frontend on 5173, a backend on 8000 and Postgres on 5432, new ports start at:

| Worktree | Frontend | Backend | Postgres |
|---|---|---|---|
| 1 agent-1 | 25174 | 28001 | 25433 |
| 2 agent-2 | 25175 | 28002 | 25434 |
| 3 agent-3 | 25176 | 28003 | 25435 |

A port that is taken moves to the next free one, so read the real ports from `wtc list`. Each agent then works inside its own worktree with no selector at all:

```bash
wtc exec backend npm test     # this worktree's container
wtc logs backend --tail 50    # why something failed
wtc restart --wait            # after changing the compose file or a Dockerfile
```

Open the three frontend URLs side by side and compare what each agent built. When one wins, bring it back and clean up:

```bash
wtc promote agent-2           # agent-2's changes, uncommitted, in your checkout
git add -A && git commit -m "feat: from agent 2"
wtc down agent-1 agent-3      # remove those stacks and their volumes
wtc clean --dry-run           # preview removing every stack and finished worktree
wtc clean
```

`wtc down` removes the named stacks only. `wtc clean` tears down every worktree's stack and deletes all their volumes, then removes worktrees that hold no work. `wtc stop` keeps containers and data if you only want to pause.

## Let the agents drive it: the MCP server

`wtc mcp` is an MCP server over stdio. Started inside a worktree, its tools act on that worktree's stack unless another is named. The usual loop for an agent:

- `wtc_start`: start the stack and wait until it is healthy; returns its ports, or the services that failed with their last log lines;
- `wtc_list`: URLs and per-service state as JSON;
- `wtc_exec`: run a command in a service container and get its exit code and output;
- `wtc_logs`: the end of a stack's logs;
- `wtc_down`: remove the stack when the work is done.

There are also `wtc_stop`, `wtc_restart`, `wtc_promote`, `wtc_clean`, `wtc_prune` and `wtc_doctor`. `wtc_exec`, `wtc_stop`, `wtc_restart`, `wtc_down`, `wtc_promote`, `wtc_clean` and `wtc_prune` are marked destructive, so clients can ask before running them.

Register it in Claude Code for every project:

```bash
claude mcp add --scope user wtc -- wtc mcp
```

Or install the Claude Code plugin, which adds the MCP server and the agent skill, and runs the server with `npx`, pinned to the release the plugin came with:

```bash
claude plugin marketplace add mostafasudo/worktree-compose
claude plugin install worktree-compose@worktree-compose
```

For other tools:

```bash
codex mcp add wtc -- wtc mcp
gemini extensions install https://github.com/mostafasudo/worktree-compose
code --add-mcp '{"name":"wtc","type":"stdio","command":"wtc","args":["mcp"]}'
```

Cursor reads `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "wtc": { "command": "wtc", "args": ["mcp"] }
  }
}
```

After upgrading `wtc`, restart the MCP client so it runs the new version.

## The agent skill

`wtc` ships an agent skill that teaches the worktree loop and the rules that prevent mistakes: read the ports instead of assuming them, use `wtc exec` rather than `docker exec <name>`, and know that `down` removes one stack while `clean` removes all of them.

```bash
wtc skill --install               # ~/.claude/skills/worktree-compose/SKILL.md
wtc skill --dir ~/my-agent/skills # <dir>/worktree-compose/SKILL.md
```

The Claude Code plugin and the Gemini CLI extension bring their own copy, so you don't need `wtc skill --install` with either.

## Setup per agent tool

Each tool creates worktrees and runs setup in its own way:

- [Claude Code](/agents/claude-code)
- [Cursor](/agents/cursor)
- [Codex](/agents/codex)
- [Conductor](/agents/conductor)
- [Gemini CLI](/agents/gemini-cli)
- [GitHub Copilot CLI](/agents/copilot-cli)
- [OpenCode](/agents/opencode)
- [VS Code](/agents/vscode)

## What wtc doesn't do

worktree-compose doesn't create worktrees or run agents; your agent tool or `git worktree add` does that. It needs Docker or Podman on the machine, so it doesn't help a cloud sandbox with no container engine. And every stack is a real set of containers: for a heavy stack, start part of it (`wtc start --service web`) or share services that hold nothing branch-specific (`shared` in `.wtcrc.json`).

## FAQ

### How do I run multiple Claude Code agents in parallel?

Start each in its own git worktree (`claude --worktree <name>`, or `git worktree add`), and give each worktree its own stack with `wtc start --wait`. The MCP server lets each agent start and inspect its own stack.

### Do git worktrees isolate the database?

No. A worktree isolates files only. Each worktree needs its own Compose project for its own database; see [one database per worktree](/guides/database-per-git-worktree).

### How many agents can run at once?

As many stacks as your machine can hold. Ports never collide, because each new port moves to the next free one.

### Which command removes one agent's stack?

`wtc down` inside that worktree, or `wtc down agent-1` from anywhere. Don't use `wtc clean` for that: it removes every worktree's stack.
