# worktree-compose (wtc): a Docker Compose stack per git worktree

> A database per worktree: Docker Compose for git worktrees, so one branch's migrations don't break the others. Run one Docker Compose project in several git worktrees, one per AI coding agent, each with its own database, containers, ports and .env, from the compose file you already have.

Source: https://www.worktree-compose.com/

```bash
npm install -g worktree-compose
git worktree add -b feature ../myapp-feature
cd ../myapp-feature
wtc start --wait   # its own database, containers and ports
wtc list           # every stack with its URL and ports
```

Without installing: `npx worktree-compose start --wait`. Never `npx wtc`: an unrelated npm package has that name.

## Git worktrees split your code, not your database

Every worktree still talks to the same dev database. One branch runs a migration, and the others are on a schema their code doesn't know, often with no error that says why. wtc gives each worktree its own. No more "port is already allocated" or container name conflicts either.

The demo shows the whole loop in 46 seconds: four agents in four git worktrees, each with its own Compose stack. Compare them live, promote the winner into main with `wtc promote`, then clean up with `wtc clean`.

## No config, no edits to your compose file

Each worktree gets its own Compose project and database volume, and a copy of `.env` with its `localhost` ports pointed at them, so a migration you run there stays there. A new database starts empty: run your migrations, or use `wtc start --seed` to begin with a copy of main's data. Hardcoded ports and `container_name` are remapped at runtime. Works with Docker Compose v2, Podman, OrbStack, Colima and Kiri. Every command: https://www.worktree-compose.com/docs

## Parallel AI coding agents run their own stacks

`wtc mcp` is a built-in MCP server. An agent in a worktree can start its own stack, wait until it is healthy, read its ports, run commands in it and remove it. Setup guides: https://www.worktree-compose.com/agents

## Questions

### Can each git worktree have its own database?

Yes, when the database is in your compose file. Each worktree's stack runs as its own Compose project, so its Postgres, MySQL or Redis gets its own volume, and localhost URLs in its .env point at its own ports. A migration run in one worktree stays there. A database outside your compose file, or a volume with a fixed name, is still shared.

More: https://www.worktree-compose.com/guides/database-per-git-worktree

### Do I have to run my migrations in every worktree?

Once per worktree, because a new database starts empty and wtc doesn't run migrations for you. If your compose file already runs them on start, nothing changes. To skip most of it, wtc start --seed (or seedVolumes in .wtcrc.json) copies the main checkout's volumes into a new stack, so only that branch's own migrations are left.

More: https://www.worktree-compose.com/guides/database-per-git-worktree

### How do I run Docker Compose in several git worktrees at once?

Give each worktree its own Compose project name and its own host ports. worktree-compose does both from the compose file you already have: run wtc start inside a worktree and it gets free host ports, its own containers, networks and volumes, and its own env files, next to every other worktree's stack.

More: https://www.worktree-compose.com/guides/git-worktree-docker-compose

### Why does my second worktree fail with "port is already allocated"?

Both checkouts publish the same host port, such as 5432:5432, and only one process can bind it. wtc gives every worktree free host ports and keeps them, and remaps hardcoded ports at runtime without editing the compose file (Docker Compose 2.24.4 or newer).

More: https://www.worktree-compose.com/guides/port-is-already-allocated

### How do I get my .env files into a new git worktree?

git worktree add only brings tracked files, so a gitignored .env stays behind. wtc start copies the env file from the main checkout on every start, along with the other untracked files the stack reads and anything .worktreeinclude lists, and points localhost ports in it at the worktree's own ports.

More: https://www.worktree-compose.com/guides/env-files-in-git-worktrees

### How do I run several AI coding agents in parallel, each with its own stack?

Put each agent in its own git worktree and give each worktree its own Compose stack. wtc has a built-in MCP server, so Claude Code, Cursor, Codex, Gemini CLI or VS Code can start their stack, wait until it is healthy, read its ports, run commands in it and remove it on their own.

More: https://www.worktree-compose.com/guides/parallel-ai-coding-agents

### Does worktree-compose change my docker-compose.yml?

No. wtc never writes a file git tracks. Hardcoded host ports, container_name and pinned subnets are remapped through a compose override it generates in .git/wtc/compose/, outside your working tree.

More: https://www.worktree-compose.com/docs/start

### What does it cost and what does it need?

It is free and MIT licensed. It needs Node.js 20 or newer, Git 2.17 or newer, and Docker with Compose v2 or Podman, and works with Docker Desktop, OrbStack, Colima and Kiri. Install it with npm install -g worktree-compose, or run npx worktree-compose without installing.

More: https://www.worktree-compose.com/compare/docker-compose-project-name

## More

- Guides: https://www.worktree-compose.com/guides
- Agents: https://www.worktree-compose.com/agents
- Comparisons: https://www.worktree-compose.com/compare
- llms.txt: https://www.worktree-compose.com/llms.txt
- GitHub: https://github.com/mostafasudo/worktree-compose
