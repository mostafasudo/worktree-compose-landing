---
title: "wtc doctor: check what would break worktree isolation"
description: wtc doctor checks git, the compose engine, ports and compose settings that break isolation between git worktree stacks, and says how to fix each one.
nav: wtc doctor
order: 12
updated: 2026-12-19
---
`wtc doctor` prints a ✔ / ⚠ / ✖ checklist with hints, so [worktree-compose](/) finds what would break isolation between worktree stacks before it bites.

```text
wtc doctor [--json]
```

## Examples

```bash
wtc doctor            # the checklist with hints
wtc doctor --json     # the same checks as JSON
```

Without a global install, run `npx worktree-compose doctor`.

## What it checks

- git version;
- repository and main-checkout detection;
- config parsed (`.wtcrc.json` or `package.json#wtc`);
- compose file found and parsed, with its services and included files;
- compose engine and version, and when it doesn't work, whether `WTC_COMPOSE_COMMAND`, `composeCommand` or auto-detection chose it;
- daemon reachable;
- isolatable ports, including hardcoded ones remapped at runtime, or why they can't be;
- isolation warnings, host ports written into a service's `environment` among them;
- shared services;
- the untracked paths copied into each worktree, and bind-mounted directories too large to copy unasked;
- missing worktrees and orphaned stacks;
- each worktree's stack state;
- ports of stopped stacks that something else has taken (the next start moves them).

`wtc doctor` is read-only. It exits 1 if any check fails, so it works as a step in a script.

## Settings that break isolation

`wtc doctor` and `wtc start` warn about compose settings that make worktree stacks collide or share data:

- **Hardcoded host ports, `container_name: db`, a pinned subnet.** `wtc` remaps all three at runtime with Docker Compose 2.24.4 or newer, and only warns when it can't.
- **Host port ranges** (`"8000-8010:8000-8010"`): not remapped, so every stack binds the same ports.
- **`network_mode: host`**: the service listens on the host, on the same ports in every stack.
- **Top-level volumes or networks with a fixed `name:` or `external: true`**: every stack shares them.
- **A host directory outside the repository mounted read-write**: every stack mounts the same one.
- **A host port in a service's `environment`** (`KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://127.0.0.1:9092`): clients on the host that follow it reach the main checkout's stack. Write the port as a variable in both places.

## Flags

| Flag | What it does |
|------|--------------|
| `--json` | Print the checks as JSON |

The MCP tool `wtc_doctor` runs the same checks and returns JSON. It takes no parameters and is read-only. See [wtc mcp](/docs/mcp).

## Related commands

- [wtc list](/docs/list): the status, URL and ports of every stack
- [wtc start](/docs/start): prints the same isolation warnings when it starts a stack
- [wtc prune](/docs/prune): tear down the orphaned stacks `doctor` reports
- [wtc logs](/docs/logs): read a failing service's logs

## FAQ

### Why are my ports not changing between worktrees?

Run `wtc doctor`: it lists which ports are isolated, and whether hardcoded ones are remapped at runtime or why not. Remapping needs Docker Compose 2.24.4 or newer; otherwise write host ports as `${VAR:-default}` with an upper-case variable.

### Which Docker engine is wtc using?

`wtc doctor` shows which compose engine was picked, its version, and whether its daemon answers. To pick another, set `WTC_COMPOSE_COMMAND`, for example `"podman compose"`.

### Does wtc doctor change anything?

No. It is read-only and never writes the registry. It shows the identity and ports a new worktree will get without recording them.
