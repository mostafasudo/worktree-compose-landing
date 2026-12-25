/*
 * Copy the page shares with its tests and with scripts/poster.mjs. This file
 * imports nothing, so Node can load it with type stripping.
 */

/** Global, so `wtc` is on PATH for the shell and for MCP clients. */
export const INSTALL = "npm install -g worktree-compose";

export type Command = {
  name: string;
  usage: string;
  desc: string;
  example: string;
};

export const COMMANDS: Command[] = [
  {
    name: "start",
    usage: "[worktrees...] [--wait] [--service <name>]",
    desc: "Gives the stack its own host ports and keeps them, copies the untracked files it needs from main (env files, bind-mounted certificates), points localhost URLs in its env files at its own ports, remaps hardcoded ports, container_name and fixed subnets through a compose override it generates, and runs compose up -d --build. Inside a worktree it starts that worktree; name others by index, branch, directory or path, or pass --all. --wait returns when every service is healthy, or fails with the services that are not and their logs. --service brings up one service and what it depends on. --no-build skips the rebuild.",
    example: "wtc start --wait",
  },
  {
    name: "stop",
    usage: "[worktrees...]",
    desc: "Stops the containers of a stack: the one you are in, the ones you name, or all of them with --all. Containers and volumes are kept, so wtc start resumes them with their data.",
    example: "wtc stop",
  },
  {
    name: "restart",
    usage: "[worktrees...] [--wait] [--no-build]",
    desc: "Stops, then does everything start does: changed services are recreated and the data and ports are kept. Use it after changing the compose file, a Dockerfile, env values or config.",
    example: "wtc restart --wait",
  },
  {
    name: "down",
    usage: "[worktrees...] [--keep-volumes]",
    desc: "Removes one worktree's stack: its containers, networks and volumes, so its data is deleted. The worktree, its index and its ports stay, and no other stack is touched. --keep-volumes keeps the data.",
    example: "wtc down",
  },
  {
    name: "list",
    usage: "[worktrees...] [--json]",
    desc: "Every worktree with its branch, status, health, URL and ports. With --json it also lists each service with its state, health and ports, for scripts and agents.",
    example: "wtc list --json",
  },
  {
    name: "exec",
    usage: "<service> <command...>",
    desc: "Runs a command in a service container of the worktree's own stack, from any directory, and passes its exit code through. A docker exec web copied from a project's scripts reaches the main checkout's container; this reaches the worktree's. -w names another worktree.",
    example: "wtc exec web bin/test",
  },
  {
    name: "logs",
    usage: "[services...] [--tail <n>] [-f]",
    desc: "Shows the logs of the worktree's stack, or of the services you name. -f follows them.",
    example: "wtc logs web --tail 50",
  },
  {
    name: "compose",
    usage: "<args...>",
    desc: "Runs any compose command on the worktree's stack, with its project name, compose files and ports.",
    example: "wtc compose run --rm web bin/setup",
  },
  {
    name: "promote",
    usage: "<worktree> [--force]",
    desc: "Copies a worktree's added, changed and deleted files into your current checkout as uncommitted changes. The env files wtc wrote stay behind. It stops if a file it would touch has local edits, or if your branch changed that file since the worktree branched; --force overrides the second check.",
    example: "wtc promote feature-auth",
  },
  {
    name: "clean",
    usage: "[--dry-run] [--force] [--keep-worktrees] [--sweep]",
    desc: "Runs compose down -v on every stack this checkout owns, which deletes their volumes and the data in them, then removes the worktrees and sweeps leftovers it can prove are its own. Worktrees with uncommitted work, commits on no branch, unpushed submodule commits or a lock are kept unless you pass --force. --keep-worktrees keeps the checkouts but still deletes the volumes; to stop everything and keep the data, run wtc stop --all, and to remove a single stack, wtc down. --sweep also removes stacks left by worktrees whose directory is gone, such as wtc 0.2 leftovers. --dry-run shows the plan first.",
    example: "wtc clean --dry-run",
  },
  {
    name: "prune",
    usage: "[--dry-run]",
    desc: "Deleted a worktree before stopping it? prune tears down the stack it left behind, containers, networks and volumes, and forgets the worktree.",
    example: "wtc prune",
  },
  {
    name: "doctor",
    usage: "[--json]",
    desc: "Checks git, the compose command and its engine, and isolation: the hardcoded ports, container_name values and fixed subnets wtc remaps at runtime (or why it cannot), volumes and host directories every stack would share, the untracked files it copies into worktrees, and a daemon that does not answer.",
    example: "wtc doctor",
  },
  {
    name: "skill",
    usage: "[--install] [--dir <path>]",
    desc: "Prints the bundled agent skill. --install writes it to ~/.claude/skills/worktree-compose, so Claude Code loads it in every project; --dir puts it under another skills folder.",
    example: "wtc skill --install",
  },
  {
    name: "mcp",
    usage: "",
    desc: "Starts the MCP server on stdio, so an agent working in a worktree can start its stack, wait until it is healthy, run commands in it, read its logs and remove it on its own.",
    example: "wtc mcp",
  },
];

/** The MCP server's tools: every command except skill, mcp and the compose passthrough. */
export const MCP_TOOLS = COMMANDS.filter((c) => !["skill", "mcp", "compose"].includes(c.name)).map(
  (c) => `wtc_${c.name}`,
);

/** Registers the server for every project, not only the directory it runs in. */
export const CLAUDE_MCP_ADD = "claude mcp add --scope user wtc -- wtc mcp";

export type Faq = { q: string; a: string; href: string; more: string };

/**
 * The questions people search for, answered in full in the words they search
 * with, for /llms.txt and /index.md. The home page shows HOME_FAQ instead.
 */
export const FAQ: Faq[] = [
  {
    q: "How do I run Docker Compose in several git worktrees at once?",
    a: "Give each worktree its own Compose project name and its own host ports. worktree-compose does both from the compose file you already have: run wtc start inside a worktree and it gets free host ports, its own containers, networks and volumes, and its own env files, next to every other worktree's stack.",
    href: "/guides/git-worktree-docker-compose",
    more: "Docker Compose in git worktrees",
  },
  {
    q: "Why does my second worktree fail with \"port is already allocated\"?",
    a: "Both checkouts publish the same host port, such as 5432:5432, and only one process can bind it. wtc gives every worktree free host ports and keeps them, and remaps hardcoded ports at runtime without editing the compose file (Docker Compose 2.24.4 or newer).",
    href: "/guides/port-is-already-allocated",
    more: "Fixing port is already allocated",
  },
  {
    q: "Can each git worktree have its own database?",
    a: "Yes. Each worktree's stack runs as its own Compose project, so its Postgres, MySQL or Redis gets its own named volume, and localhost URLs in its .env point at its own ports. seedVolumes copies the main checkout's data into a new stack once, if you want to start from it.",
    href: "/guides/database-per-git-worktree",
    more: "One database per worktree",
  },
  {
    q: "How do I get my .env files into a new git worktree?",
    a: "git worktree add only brings tracked files, so a gitignored .env stays behind. wtc start copies the env file from the main checkout on every start, along with the other untracked files the stack reads and anything .worktreeinclude lists, and points localhost ports in it at the worktree's own ports.",
    href: "/guides/env-files-in-git-worktrees",
    more: ".env files in git worktrees",
  },
  {
    q: "How do I run several AI coding agents in parallel, each with its own stack?",
    a: "Put each agent in its own git worktree and give each worktree its own Compose stack. wtc has a built-in MCP server, so Claude Code, Cursor, Codex, Gemini CLI or VS Code can start their stack, wait until it is healthy, read its ports, run commands in it and remove it on their own.",
    href: "/guides/parallel-ai-coding-agents",
    more: "Parallel AI coding agents",
  },
  {
    q: "Does worktree-compose change my docker-compose.yml?",
    a: "No. wtc never writes a file git tracks. Hardcoded host ports, container_name and pinned subnets are remapped through a compose override it generates in .git/wtc/compose/, outside your working tree.",
    href: "/docs/start",
    more: "What wtc start does",
  },
  {
    q: "What does it cost and what does it need?",
    a: "It is free and MIT licensed. It needs Node.js 20 or newer, Git 2.17 or newer, and Docker with Compose v2 or Podman, and works with Docker Desktop, OrbStack, Colima and Kiri. Install it with npm install -g worktree-compose, or run npx worktree-compose without installing.",
    href: "/compare/docker-compose-project-name",
    more: "Compared with docker compose -p",
  },
];

/**
 * What the home page shows, and what its FAQPage schema says: one or two short
 * lines each. The detail is on the page each answer links to.
 */
export const HOME_FAQ: Faq[] = [
  {
    q: "Does every worktree get its own database?",
    a: "Yes. It starts empty, or as a copy of main's data with --seed.",
    href: "/guides/database-per-git-worktree",
    more: "One database per worktree",
  },
  {
    q: "What happens to my .env?",
    a: "wtc copies it from main and points its localhost ports at the worktree.",
    href: "/guides/env-files-in-git-worktrees",
    more: ".env files in worktrees",
  },
  {
    q: "Does it change my compose file?",
    a: "No. Hardcoded ports and container names are remapped at runtime.",
    href: "/docs/start",
    more: "What wtc start does",
  },
  {
    q: "What does it need?",
    a: "Node.js 20+, Git 2.17+, and Docker with Compose v2 or Podman. OrbStack, Colima and Kiri work too.",
    href: "/guides/git-worktree-docker-compose",
    more: "Docker Compose in git worktrees",
  },
  {
    q: "What does it cost?",
    a: "Nothing. It is free and MIT licensed.",
    href: "/compare",
    more: "How it compares",
  },
];
