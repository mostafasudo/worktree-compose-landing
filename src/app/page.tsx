import type { CSSProperties } from "react";
import { AgentSetup } from "./components/AgentSetup";
import { Cmd, Ln } from "./components/Code";
import { CopyButton, InstallButton } from "./components/CopyButton";
import { DemoVideo } from "./components/DemoVideo";
import { InstallBand } from "./components/InstallBand";
import { Reveal } from "./components/Reveal";
import { INSTALL } from "./lib/content";

const REPO = "https://github.com/mostafasudo/worktree-compose";
const NPM = "https://www.npmjs.com/package/worktree-compose";
const DEVHUNT = "https://devhunt.org/tool/worktree-compose";
const DOCS = `${REPO}/blob/main/docs/README.md`;

/** Stagger index for entrance motion. */
const i = (n: number) => ({ ["--i" as string]: n }) as CSSProperties;

/* The quick start from the wtc README. */
const START = [
  ["git worktree add -b feature ../myapp-feature", ""],
  ["cd ../myapp-feature", ""],
  ["wtc start --wait", "its own ports, containers and volumes"],
  ["wtc list", "every stack with its URL and ports"],
] as const;

function BranchMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
      <path d="M7 3v13" />
      <circle cx="7" cy="19" r="2.6" />
      <circle cx="17" cy="6" r="2.6" />
      <path d="M17 8.6a9 9 0 0 1-8 9.6" />
    </svg>
  );
}

export default function Home() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Reveal />

      {/* ─── First screen ─── */}
      <header className="hero">
        <nav className="topline" aria-label="Primary">
          <a href="#top" className="wordmark" id="top">
            <BranchMark />
            worktree-compose
          </a>
          <ul className="toplinks">
            <li>
              <a href="#demo">Demo</a>
            </li>
            <li>
              <a href="#start">Start</a>
            </li>
            <li>
              <a href="#agents">Agents</a>
            </li>
            <li className="keep">
              <a href={REPO} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </li>
          </ul>
        </nav>

        <h1 className="hero-title">
          <span className="line">
            <span style={i(0)}>A stack per</span>
          </span>
          <span className="line line-2">
            <span style={i(1)}>worktree.</span>
          </span>
        </h1>

        <div className="hero-foot">
          <div>
            <p className="lead" data-rise style={i(0)}>
              Zero-config Docker Compose isolation for git worktrees: every worktree gets its own ports,
              containers and volumes, from the compose file you already have.
            </p>
            <p className="hero-meta" data-rise style={i(1)}>
              <a href={DEVHUNT} className="link" target="_blank" rel="noopener noreferrer">
                #1 Product of the Week on DevHunt
              </a>
              <a href={REPO} className="link" target="_blank" rel="noopener noreferrer">
                Star it on GitHub
              </a>
              <a href={NPM} className="link" target="_blank" rel="noopener noreferrer">
                worktree-compose on npm
              </a>
            </p>
          </div>
          <div className="hero-action" data-rise style={i(2)}>
            <InstallButton command={INSTALL} />
            <p>
              then <code>wtc start</code> in any repo with worktrees
            </p>
          </div>
        </div>
      </header>

      <main id="main">
        {/* ─── Demo ─── */}
        <section className="demo" id="demo" aria-labelledby="demo-h">
          <div className="wrap">
            <div className="demo-head">
              <h2 id="demo-h" className="h-section" data-reveal>
                The whole loop in 46 seconds
              </h2>
              <p data-reveal style={i(1)}>
                Four agents, four worktrees, four stacks on their own ports. Compare them live, promote the winner
                into main, then clean up.
              </p>
            </div>
            <DemoVideo />
          </div>
        </section>

        {/* ─── Quick start ─── */}
        <section className="quick wrap" id="start" aria-labelledby="start-h">
          <div className="quick-text">
            <h2 id="start-h" className="h-section" data-reveal>
              No config
            </h2>
            <p data-reveal style={i(1)}>
              wtc reads the compose file you already have and never edits it. Works with Docker Compose v2,
              Podman, OrbStack, Colima and Kiri.{" "}
              <a href={DOCS} className="link" target="_blank" rel="noopener noreferrer">
                Every command and option is in the docs.
              </a>
            </p>
          </div>
          <div className="panel quick-panel" data-reveal style={i(2)}>
            <div className="panel-bar">
              <code>~/myapp</code>
              <CopyButton text={START.map(([c]) => c).join("\n")} label="Copy the commands" />
            </div>
            <pre>
              <code>
                {START.map(([c, note]) => (
                  <span key={c}>
                    <Cmd>{c}</Cmd>
                    {note ? (
                      <Ln ind={4}>
                        <span className="c-dim"># {note}</span>
                      </Ln>
                    ) : null}
                  </span>
                ))}
              </code>
            </pre>
          </div>
        </section>

        {/* ─── Agents ─── */}
        <section className="agents" id="agents" aria-labelledby="agents-h">
          <div className="wrap">
            <div className="agents-head">
              <h2 id="agents-h" className="h-section" data-reveal>
                Agents run their own stacks
              </h2>
              <p data-reveal style={i(1)}>
                <code>wtc mcp</code> is a built-in MCP server. An agent in a worktree can start its own stack, wait
                until it is healthy, read its ports, run commands in it and remove it.
              </p>
            </div>
            <div className="agents-grid">
              <div className="agents-setup" data-reveal style={i(2)}>
                <AgentSetup />
              </div>
            </div>
          </div>
        </section>

        {/* ─── Install ─── */}
        <InstallBand command={INSTALL} />
      </main>

      {/* ─── Footer ─── */}
      <footer className="footer">
        <p className="footer-name" aria-hidden="true" data-reveal>
          <span>worktree-</span>
          <span>compose</span>
        </p>
        <div className="footer-row">
          <ul className="places">
            <li>
              <a href={REPO} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </li>
            <li>
              <a href={NPM} target="_blank" rel="noopener noreferrer">
                npm
              </a>
            </li>
            <li>
              <a href={DEVHUNT} target="_blank" rel="noopener noreferrer">
                DevHunt
              </a>
            </li>
            <li>
              <a href="https://x.com/mostafasudo" target="_blank" rel="noopener noreferrer">
                @mostafasudo
              </a>
            </li>
          </ul>
          <div className="footer-cols">
            <div>
              <h3>On this page</h3>
              <ul>
                <li>
                  <a href="#demo">Demo</a>
                </li>
                <li>
                  <a href="#start">Start</a>
                </li>
                <li>
                  <a href="#agents">Agents</a>
                </li>
              </ul>
            </div>
            <div>
              <h3>Project</h3>
              <ul>
                <li>
                  <a href={`${REPO}/blob/main/docs/README.md`} target="_blank" rel="noopener noreferrer">
                    Docs
                  </a>
                </li>
                <li>
                  <a href={`${REPO}/releases`} target="_blank" rel="noopener noreferrer">
                    Releases
                  </a>
                </li>
                <li>
                  <a href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer">
                    Issues
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3>Files</h3>
              <ul>
                <li>
                  <a href="/SKILL.md">SKILL.md</a>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="legal">
          <span>
            MIT License. Built by{" "}
            <a href="https://x.com/mostafasudo" className="link" target="_blank" rel="noopener noreferrer">
              @mostafasudo
            </a>
            .
          </span>
          <a href="#top" className="link">
            Back to top
          </a>
        </div>
      </footer>
    </>
  );
}
