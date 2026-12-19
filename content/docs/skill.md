---
title: "wtc skill: install the worktree-compose agent skill"
description: wtc skill prints or installs the agent skill that teaches AI coding agents the git worktree workflow with wtc, into ~/.claude/skills or a folder you choose.
nav: wtc skill
order: 13
updated: 2026-12-19
---
`wtc skill` prints the agent skill bundled with [worktree-compose](/), or installs it where your coding agent loads skills, so the agent knows how to run its own worktree stack.

```text
wtc skill [--install] [--dir <path>]
```

## Examples

```bash
wtc skill --install               # ~/.claude/skills/worktree-compose/SKILL.md
wtc skill --dir ~/my-agent/skills # <dir>/worktree-compose/SKILL.md
wtc skill                         # print it
```

Without a global install, run `npx worktree-compose skill`.

## What it does

With no flags, `wtc skill` prints the bundled skill, a `SKILL.md` file. With `--install`, it writes it to `~/.claude/skills/worktree-compose/SKILL.md`, where Claude Code loads it in every project. With `--dir <path>`, it installs it to `<path>/worktree-compose/SKILL.md` instead, for an agent that reads skills from another folder.

The skill installed this way is the copy that matches your installed version of `wtc`. Re-run `wtc skill --install` after upgrading `wtc`.

## Install paths

| Command | Where the skill goes |
|---------|----------------------|
| `wtc skill --install` | `~/.claude/skills/worktree-compose/SKILL.md` |
| `wtc skill --dir <path>` | `<path>/worktree-compose/SKILL.md` |
| `wtc skill` | printed to the terminal, nothing written |

## What the skill teaches

The skill teaches AI coding agents the worktree workflow:

- the loop inside a worktree: `wtc start --wait`, `wtc exec ...`, `wtc logs ...`, `wtc down`;
- the rules that prevent mistakes: read the ports, use `wtc exec` rather than `docker exec <name>`, and know `down` from `clean`;
- the commands and the config;
- the MCP tools.

The source is [SKILL.md](https://github.com/mostafasudo/worktree-compose/blob/main/SKILL.md) in the repository.

## With the Claude Code plugin or the Gemini CLI extension

The Claude Code plugin and the Gemini CLI extension bring their own copy of the skill, so with either one you don't need `wtc skill --install`. Update them, then restart the client:

```bash
claude plugin update worktree-compose@worktree-compose
gemini extensions update worktree-compose
```

The plugin and the extension also add the MCP server. See [wtc mcp](/docs/mcp) for their install commands.

## Flags

| Flag | What it does |
|------|--------------|
| `--install` | Write the skill to `~/.claude/skills/worktree-compose/SKILL.md` |
| `--dir <path>` | Install it to `<path>/worktree-compose/SKILL.md` instead |

## Related commands

- [wtc mcp](/docs/mcp): the MCP server the skill's tools section describes
- [wtc start](/docs/start): the first step of the agent's loop
- [wtc exec](/docs/exec): how the agent runs commands in its own stack
- [wtc down](/docs/down): how the agent removes its stack when done

## FAQ

### Where does wtc skill --install put the skill?

In `~/.claude/skills/worktree-compose/SKILL.md`. Use `--dir <path>` to install it to `<path>/worktree-compose/SKILL.md` for an agent that reads skills from another folder.

### Do I need wtc skill --install if I use the Claude Code plugin?

No. The Claude Code plugin and the Gemini CLI extension bring their own copy of the skill. Update the plugin or extension to get a newer one.

### Do I need to reinstall the skill after upgrading wtc?

Yes. Re-run `wtc skill --install` after upgrading, so the skill matches the installed version.
