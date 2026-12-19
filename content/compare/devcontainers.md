---
title: Git worktrees with devcontainers vs worktree-compose
description: Dev containers and git worktrees clash because a worktree's .git file points at the main repo's path. How to fix it, and when a stack per worktree is simpler.
nav: vs devcontainers
order: 4
updated: 2026-12-19
---
Git worktrees break inside a dev container unless the main repository's `.git` directory is mounted at the path the worktree's `.git` file points to; [worktree-compose](/) (`wtc`) avoids that by leaving your code and tools on the host and giving each worktree only its own Docker Compose stack of services.

```bash
# worktree-compose: code and git on the host, services per worktree
npm install -g worktree-compose
git worktree add -b feature ../myapp-feature
cd ../myapp-feature
wtc start --wait
```

## Short verdict

- **Pick dev containers** when the point is a reproducible toolchain: the same compilers, language servers and CLIs for everyone, inside a container. Expect extra setup to make worktrees work in them.
- **Pick worktree-compose** when your tools already run on the host and the problem is the services: ports, databases and caches colliding between worktrees.
- They aren't exclusive, but they don't plug into each other either. `wtc` runs compose stacks; it doesn't create or attach dev containers.

## Why worktrees break in a dev container

A linked worktree has no `.git` directory. It has a `.git` file that points into the main repository's git directory. Git's [worktree docs](https://git-scm.com/docs/git-worktree) put it this way: in a linked worktree, `$GIT_DIR` points to a private directory such as `/path/main/.git/worktrees/test-next`, and "these settings are made in a `.git` file located at the top directory of the linked worktree." By default that link is an absolute host path.

A dev container mounts your workspace somewhere else, such as `/workspaces/myapp-feature`. Inside, git reads the `.git` file, looks for `/Users/you/code/myapp/.git/worktrees/feature`, and finds nothing, because the main repository was never mounted at that path. Git commands fail, and so does anything that calls git: your editor's source control, pre-commit hooks, an agent that commits.

## How people make it work

- **Mount the main repository's `.git` at the same absolute path.** One [devcontainer worktree guide](https://tessl.io/registry/daaain/devcontainer-security/files/WORKTREE-SUPPORT.md) does exactly this, because "if we mount `.git` to a different path, git won't find it." The container then sees the path the `.git` file names.
- **Link worktrees with relative paths.** Git has `git worktree add --relative-paths` and the `worktree.useRelativePaths` setting, which store relative links instead of absolute ones. Git's docs note that this turns on the `extensions.relativeWorktrees` setting, "thus making it incompatible with older versions of Git." The main repository still has to be reachable at the same relative place inside the container.
- **Run one dev container per worktree.** Each worktree opens in its own container, with the mount fix above.

Editor support varies too. VS Code's [worktree docs for agents](https://code.visualstudio.com/docs/agents/run/worktrees) say Dev Container sessions "work directly in the container workspace and don't offer New Worktree."

## The services problem is still there

Even with git working, a dev container defined with `dockerComposeFile` brings up its compose services for each workspace. If that compose file publishes host ports or sets fixed container names, two worktrees opened at once still clash on them, which is the problem `wtc` exists for.

## The differences

| | Dev containers | worktree-compose |
|---|---|---|
| What runs in containers | Your editor's tools and the app, often plus services | Only the services in your compose file |
| Toolchain the same for everyone | Yes, that is the point | No, tools stay on each developer's host |
| Git in a linked worktree | Needs the main `.git` mounted at a matching path, or relative links | Works, git runs on the host |
| Per-worktree host ports | Up to you | Allocated per worktree, kept across restarts |
| Per-worktree database | If you set the project name and ports per workspace | Default |
| `.env` and untracked files | Up to you | Copied from main, `localhost` ports rewritten |
| Config | `devcontainer.json`, often a Dockerfile and compose file | Your existing compose file; optional `.wtcrc.json` |

## What worktree-compose does not do

- It doesn't give you a reproducible toolchain. Node, Ruby or Python versions on the host are your business.
- It doesn't read `devcontainer.json`, attach an editor, or run `postCreateCommand`.
- It doesn't fix git inside containers. Your code runs on the host, and only services run in containers.
- It does find a single compose file in `.devcontainer/` when the repository root has none, and then runs that file as a separate stack per worktree. That is useful when the dev container's compose file is where your services live, but it is not the dev container itself.

## FAQ

### Why does git say "not a git repository" in my dev container worktree?

The worktree's `.git` file points at the main repository's git directory by its host path, and that path isn't mounted in the container. Mount it at the same path, or link the worktree with `--relative-paths`.

### Can I use worktree-compose inside a dev container?

`wtc` needs git, Node.js and a compose engine wherever it runs. Inside a container that means access to a Docker daemon and the same git fix as above. Running it on the host is simpler.

### Should I switch from dev containers to worktree-compose?

Only if what you need is isolated services per worktree, not an isolated toolchain. If your team depends on the container for its tools, keep it and fix the `.git` mount.
