"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { CLAUDE_MCP_ADD } from "../lib/content";
import { Cmd, highlight } from "./Code";
import { CopyButton } from "./CopyButton";

type Step = { note: string; file?: string; text?: string; render?: ReactNode; link?: { href: string; label: string } };
type Client = { id: string; label: string; steps: Step[] };

const MCP_JSON = `{
  "mcpServers": {
    "wtc": {
      "command": "wtc",
      "args": ["mcp"]
    }
  }
}`;

const PLUGIN = "claude plugin marketplace add mostafasudo/worktree-compose\nclaude plugin install worktree-compose@worktree-compose";
const GEMINI = "gemini extensions install https://github.com/mostafasudo/worktree-compose";
const VSCODE_CMD = `code --add-mcp '{"name":"wtc","type":"stdio","command":"wtc","args":["mcp"]}'`;
const CODEX = "codex mcp add wtc -- wtc mcp";

/** VS Code's one-click MCP install link, as the wtc README gives it. */
const VSCODE_LINK =
  "https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522wtc%2522%252C%2522type%2522%253A%2522stdio%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522worktree-compose%2522%252C%2522mcp%2522%255D%257D";

/** A command with a long URL or JSON argument may wrap anywhere, or it would run out of a phone-width panel. */
const loose = (text: string) => <>{text}</>;

const cmds = (text: string) => text.split("\n").map((line) => <Cmd key={line}>{line}</Cmd>);

const CLIENTS: Client[] = [
  {
    id: "claude",
    label: "Claude Code",
    steps: [
      {
        note: "The plugin adds the MCP server and the agent skill in one step:",
        file: "terminal",
        text: PLUGIN,
        render: cmds(PLUGIN),
      },
      {
        note: "Or just the MCP server, for every project:",
        file: "terminal",
        text: CLAUDE_MCP_ADD,
        render: <Cmd>{CLAUDE_MCP_ADD}</Cmd>,
      },
    ],
  },
  {
    id: "gemini",
    label: "Gemini CLI",
    steps: [
      {
        note: "The extension adds the MCP server and the agent skill:",
        file: "terminal",
        text: GEMINI,
        render: <Cmd>{loose(GEMINI)}</Cmd>,
      },
    ],
  },
  {
    id: "vscode",
    label: "VS Code",
    steps: [
      { note: "Install it in one click:", link: { href: VSCODE_LINK, label: "Install in VS Code" } },
      { note: "Or from the terminal:", file: "terminal", text: VSCODE_CMD, render: <Cmd>{loose(VSCODE_CMD)}</Cmd> },
    ],
  },
  {
    id: "codex",
    label: "Codex",
    steps: [{ note: "One command:", file: "terminal", text: CODEX, render: <Cmd>{CODEX}</Cmd> }],
  },
  {
    id: "cursor",
    label: "Cursor",
    steps: [
      {
        note: "Add it to the project's Cursor config:",
        file: ".cursor/mcp.json",
        text: MCP_JSON,
        render: highlight(MCP_JSON, "json"),
      },
    ],
  },
];

export function AgentSetup() {
  const [active, setActive] = useState(0);
  const base = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (i: number) => {
    const n = (i + CLIENTS.length) % CLIENTS.length;
    setActive(n);
    tabRefs.current[n]?.focus();
  };

  return (
    <div>
      <div className="tabs" role="tablist" aria-label="MCP client">
        {CLIENTS.map((c, i) => (
          <button
            key={c.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${c.id}`}
            aria-selected={active === i}
            aria-controls={`${base}-panel-${c.id}`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") select(i + 1);
              else if (e.key === "ArrowLeft") select(i - 1);
              else if (e.key === "Home") select(0);
              else if (e.key === "End") select(CLIENTS.length - 1);
            }}
          >
            {c.label}
          </button>
        ))}
      </div>
      {CLIENTS.map((c, i) => (
        <div
          key={c.id}
          role="tabpanel"
          id={`${base}-panel-${c.id}`}
          aria-labelledby={`${base}-tab-${c.id}`}
          hidden={active !== i}
        >
          {c.steps.map((s) => (
            <div key={s.note}>
              <p className="setup-step">{s.note}</p>
              {s.link ? (
                <a href={s.link.href} className="btn btn-solid" target="_blank" rel="noopener noreferrer">
                  {s.link.label}
                </a>
              ) : (
                <div className="panel" data-ui>
                  <div className="panel-bar">
                    <code>{s.file}</code>
                    <CopyButton text={s.text ?? ""} label={`Copy ${s.file === "terminal" ? "command" : s.file}`} />
                  </div>
                  <pre>
                    <code>{s.render}</code>
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
      <p className="setup-step">
        Any other MCP client: run <code>wtc mcp</code> as a stdio server. This needs the global install, so{" "}
        <code>wtc</code> is on your PATH.
      </p>
    </div>
  );
}
