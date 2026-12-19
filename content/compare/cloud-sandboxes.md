---
title: Cloud sandboxes vs local worktree stacks for parallel agents
description: Parallel AI coding agents need isolated environments. Cloud sandboxes isolate fully but cost money and may block Docker; local stacks are free and fast.
nav: vs cloud sandboxes
order: 5
updated: 2026-12-19
---
Cloud sandboxes give each AI coding agent a whole machine of its own, while local worktree stacks with [worktree-compose](/) give each agent its own git worktree and Docker Compose stack on your computer; sandboxes isolate more and scale past your laptop, local stacks cost nothing extra and start in seconds.

```bash
# local: one worktree and one stack per agent
npm install -g worktree-compose
git worktree add -b agent-1 ../myapp-agent-1
git worktree add -b agent-2 ../myapp-agent-2
wtc start --all --wait
wtc list
```

## Short verdict

- **Pick cloud sandboxes** when you run more agents than your machine can hold, when agents must not touch your computer at all, or when the work runs unattended for hours.
- **Pick local worktree stacks** when you run a handful of agents, want to look at each one's app in your own browser, and want your existing compose file to just work.
- Many teams use both: local stacks for the agents they watch, sandboxes for background jobs.

## What each one isolates

A cloud sandbox is a separate machine or VM. Its files, processes, ports and network are its own. Two agents can't see each other's database because they don't share a host. That is the strongest isolation there is.

A local worktree stack isolates what usually collides on one machine. Each agent works in its own git worktree, so code is separate. `wtc start` runs that worktree's compose file as its own Compose project with its own host ports, containers, networks and volumes. Two agents can run migrations at the same time without touching each other's database. They still share your CPU, memory, disk and Docker daemon.

## The trade-offs

| | Cloud sandboxes | Local worktree stacks (wtc) |
|---|---|---|
| Isolation | Whole machine per agent | Code per worktree, services per Compose project |
| Cost | Billed compute per sandbox and hour | Free beyond the machine you have |
| Setup | An environment definition: image, setup script, secrets | Your existing compose file; `wtc start` |
| Docker Compose inside | Depends on the provider; some don't allow it | Yes, it is the point |
| Start time | Provisioning plus your setup script | Containers starting on a warm Docker daemon |
| Scale | As many as you pay for | As many as your RAM and CPU hold |
| Seeing the app | Through a forwarded URL or preview | `http://localhost:<port>`, listed by `wtc list` |
| Secrets and `.env` | Uploaded to the provider | Stay on your machine; copied between worktrees |
| Data to start with | Whatever setup restores | Empty, or seeded from the main checkout's volumes |

## Docker in a sandbox

Many projects need `docker compose up` to run at all, for a database, a queue or a cache. Not every sandbox allows a Docker daemon or socket, and developers say so in forums and threads: agent environments that block Docker, or where the developer has to start the services outside the sandbox. Before you pick a provider, check whether it runs Docker Compose and nested containers, and at what extra cost.

Some tools are moving the other way and drop Docker in sandboxes. Supabase's CLI, for example, [describes a native runtime](https://supabase.com/blog/local-supabase-project-per-agent-with-or-without-docker) for one project per sandbox or CI runner, without a container engine.

## Resource use on a laptop

Local stacks are free, but not light. Each worktree runs its own copy of every service. Some ways to keep it down with `wtc`:

- **A part of the stack:** `wtc start --service web` starts only `web` and what it depends on.
- **Shared heavy services:** `{ "shared": ["elasticsearch"] }` runs one Elasticsearch in the main checkout's stack for every worktree. Keep the database per worktree.
- **Stop what's idle:** `wtc stop` stops a worktree's containers and keeps its data.
- **Clean up:** `wtc down` in a finished worktree removes its stack and volumes, and `wtc prune` removes the stacks of worktrees you already deleted.

## What worktree-compose does not do

- It doesn't create machines or VMs. Everything runs on your Docker daemon.
- It doesn't sandbox the agent. An agent in a worktree can still read your files and run commands as you; that is up to your agent tool's permissions.
- It doesn't limit CPU or memory per stack beyond what your compose file sets.
- It doesn't run in an environment without a compose engine. It needs Docker with Compose v2, or Podman.

## FAQ

### Do I need a cloud sandbox to run parallel AI coding agents?

No. Git worktrees separate the code, and a Compose project per worktree separates the services. That covers most local setups with a few agents.

### Can worktree-compose run inside a cloud sandbox?

Where the sandbox has git, Node.js 20 or newer and a working Docker or Podman compose engine, yes. Where Docker is blocked, it can't start anything.

### How many agents can I run locally?

As many stacks as your machine holds. Each worktree runs its own copy of every service it starts, so the size of your compose file decides more than the number of agents.
