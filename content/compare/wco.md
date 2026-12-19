---
title: worktree-compose vs wco
description: wco runs one central Docker Compose config against your current git worktree, with an isolated mode for parallel stacks. How it differs from worktree-compose.
nav: vs wco
order: 2
updated: 2026-12-19
---
[wco](https://pypi.org/project/wco/) runs one central Docker Compose configuration against whichever git worktree you are in, with an opt-in isolated mode for parallel stacks, while [worktree-compose](/) (`wtc`) gives every worktree its own stack by default with no config file.

```bash
# wco (Python 3.11+)
uv tool install wco
wco init                 # writes .wco.toml
wco --isolated up        # own project and ports for this worktree

# worktree-compose (Node.js 20+)
npm install -g worktree-compose
wtc start                # own project, ports and env for this worktree
```

## A note on the name

wco's source repository on GitHub is [rdlugs/worktree-compose](https://github.com/rdlugs/worktree-compose). It is a different project from this one, which is the npm package `worktree-compose` with the `wtc` command. The two share a name, not code.

## Short verdict

- **Pick wco** if you want one stack that follows you as you move between worktrees, a Python tool installed with `uv` or `pip`, or explicit control over which ports get isolated through a config file.
- **Pick worktree-compose** if you want several worktrees running at the same time without writing a config, with `.env` copied in and `localhost` URLs pointed at each worktree's ports.

## How wco works

By wco's own description, it "runs one central Docker Compose configuration against whichever Git worktree contains the current directory." `wco init` detects your compose file and writes `.wco.toml`, with the compose files, validation rules and ports. It never modifies the compose file.

By default all worktrees share one Compose project: you run the stack against the worktree you're in, and switching worktrees changes the bind-mount source, so `up` recreates the affected services.

With the global `--isolated` flag, each worktree gets its own project name and ports, so stacks can run in parallel. The ports listed in `[isolation.ports]` get the base port plus one `port_step` per slot (default step 100), recorded in a `ports.json` under your user state directory. Fixed published ports can be rotated through a generated override with the opt-in `rewrite_ports` (Docker Compose 2.24.4 or newer), and fixed container names with `rewrite_container_names`. The flag has to be on every command that targets the isolated stack.

## The differences

| | wco | worktree-compose |
|---|---|---|
| Language and install | Python 3.11+, `uv tool install wco` | Node.js 20+, `npm install -g worktree-compose` |
| License | MIT | MIT |
| Default model | One central stack, run against the current worktree | One stack per worktree |
| Parallel stacks | `--isolated` on every command | Default |
| Config | Required: `wco init` writes `.wco.toml` | Optional `.wtcrc.json` |
| Which ports are isolated | Those listed in `[isolation.ports]` | Every published port in the compose file, except host port ranges |
| Port spacing | Base + slot × `port_step` (default 100) | `20000 + default port + index`, moved up when taken |
| Hardcoded ports, container names | Opt-in `rewrite_ports`, `rewrite_container_names` | Remapped automatically, plus pinned subnets |
| Port state | `ports.json` in your user state directory | `.git/wtc/state.json` in the repository's git directory |
| `.env` | Compose loads the worktree's own `.env`; `[environment]` templates add values | Copied from main on every start, `localhost` ports rewritten |
| Untracked files (certs, env files) | Not described | Copied from main when the worktree lacks them |
| `-p` / `--project-name` | Rejected, wco controls the name | Set by `wtc`; `COMPOSE_PROJECT_NAME` written to `.env` |
| Extras | `wco stacks`, `wco ports show`, `ports reallocate` | `promote`, `prune`, `clean`, `doctor`, `--wait`, MCP server, agent skill |

Details for wco come from its [PyPI page](https://pypi.org/project/wco/) (version 1.5.0, August 2026). Its page doesn't describe named-volume isolation; in isolated mode each worktree has its own project name, and Compose names volumes after the project.

## What worktree-compose does not do

- It has no central mode. If you want one stack that follows whichever worktree you're in, without running several at once, wco's default fits that better.
- It doesn't let you choose which ports get isolated. Every published port in the compose file, except host port ranges, gets a per-worktree port.
- It doesn't use a `port_step` of 100 with fixed slots. Ports are spread by 1 by default (`portStride` changes that) and move to the next free one when taken.
- It isn't a Python tool. If your team avoids Node.js on dev machines, wco installs with `uv` or `pip`.
- It doesn't manage the main checkout's own stack.

## FAQ

### Is wco the same project as worktree-compose?

No. wco's GitHub repository is named `worktree-compose` (rdlugs/worktree-compose), but it is a separate Python tool. This site is about the npm package `worktree-compose` and its `wtc` command.

### Can wco run several worktrees at once?

Yes, with `--isolated`, which gives each worktree its own project name and the ports listed in its config.

### Which one needs less setup?

worktree-compose works without a config file. wco needs `wco init` and a `.wco.toml`.
