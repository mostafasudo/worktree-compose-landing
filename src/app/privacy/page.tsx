import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";

export const metadata: Metadata = {
  title: "Privacy | worktree-compose",
  description:
    "worktree-compose runs on your machine and collects no data: no telemetry, no accounts, nothing sent to its author.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="wrap doc-wrap">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">worktree-compose</Link>
        </nav>
        <div className="doc">
          <h1>Privacy</h1>
          <p>Last updated December 19, 2026.</p>

          <h2>The wtc command, MCP server, skill and plugins</h2>
          <p>
            worktree-compose (<code>wtc</code>) collects no data. It has no telemetry, no analytics, no accounts and no
            server of its own, and it sends nothing to its author or anyone else.
          </p>
          <p>Everything it does happens on your computer:</p>
          <ul>
            <li>
              It runs <code>git</code> and <code>docker compose</code> (or <code>podman compose</code>) in your
              repository and its worktrees.
            </li>
            <li>
              It copies untracked files the stack needs, such as <code>.env</code> files, from your main checkout into
              your worktrees, and writes its state under <code>.git/wtc/</code>. These files stay in your repository.
            </li>
            <li>It opens local ports briefly to check which ones are free.</li>
          </ul>
          <p>
            Other tools it starts make network requests of their own: <code>npx</code> downloads the package from npm,
            and Docker or Podman pull the images your compose file names. Those follow npm&apos;s and your registry&apos;s
            policies.
          </p>
          <p>
            When an AI agent uses wtc, the agent sees the command output (ports, container status, logs), and your agent
            provider&apos;s policy covers what it does with it.
          </p>

          <h2>This website</h2>
          <p>
            worktree-compose.com has no analytics, cookies or forms. It is hosted on Vercel, which keeps standard
            request logs, and loads its fonts from Google Fonts.
          </p>

          <h2>Contact</h2>
          <p>
            Questions: <a href="mailto:sudomostafa@gmail.com">sudomostafa@gmail.com</a>, or open an issue on{" "}
            <a href="https://github.com/mostafasudo/worktree-compose">GitHub</a>.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
