import Link from "next/link";
import { REPO } from "../lib/llms";
import { SECTIONS, href, pagesIn } from "../lib/pages";

const NPM = "https://www.npmjs.com/package/worktree-compose";
const DEVHUNT = "https://devhunt.org/tool/worktree-compose";

export function BranchMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
      <path d="M7 3v13" />
      <circle cx="7" cy="19" r="2.6" />
      <circle cx="17" cy="6" r="2.6" />
      <path d="M17 8.6a9 9 0 0 1-8 9.6" />
    </svg>
  );
}

/** The top line of every page but the home page, which has its own hero. */
export function SiteHeader() {
  return (
    <header className="wrap sub-top" id="top">
      <nav className="topline" aria-label="Primary">
        <Link href="/" className="wordmark">
          <BranchMark />
          worktree-compose
        </Link>
        <ul className="toplinks">
          <li>
            <Link href="/guides">Guides</Link>
          </li>
          <li>
            <Link href="/agents">Agents</Link>
          </li>
          <li>
            <Link href="/docs">Commands</Link>
          </li>
          <li className="keep">
            <a href={REPO} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}

const list = (section: keyof typeof SECTIONS, n = 99) =>
  pagesIn(section)
    .slice(0, n)
    .map((p) => (
      <li key={p.slug}>
        <Link href={href(p)}>{p.meta.nav || p.title}</Link>
      </li>
    ));

/** Every page links every guide, so search engines and agents find them all. */
export function SiteFooter({ reveal = false }: { reveal?: boolean }) {
  return (
    <footer className="footer">
      <p className="footer-name" aria-hidden="true" {...(reveal ? { "data-reveal": "" } : {})}>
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
          <li>
            <Link href="/privacy">Privacy</Link>
          </li>
        </ul>
        <div className="footer-cols">
          <div>
            <h3>
              <Link href="/guides">Guides</Link>
            </h3>
            <ul>{list("guides")}</ul>
          </div>
          <div>
            <h3>
              <Link href="/agents">Agents</Link>
            </h3>
            <ul>{list("agents")}</ul>
            <h3 className="footer-sub">
              <Link href="/stacks">Stacks</Link>
            </h3>
            <ul>{list("stacks")}</ul>
          </div>
          <div>
            <h3>
              <Link href="/compare">Compare</Link>
            </h3>
            <ul>{list("compare")}</ul>
            <h3 className="footer-sub">Project</h3>
            <ul>
              <li>
                <Link href="/docs">Commands</Link>
              </li>
              <li>
                <a href={`${REPO}/blob/main/docs/README.md`} target="_blank" rel="noopener noreferrer">
                  Full docs
                </a>
              </li>
              <li>
                <a href={`${REPO}/releases`} target="_blank" rel="noopener noreferrer">
                  Releases
                </a>
              </li>
              <li>
                <a href="/SKILL.md">SKILL.md</a>
              </li>
              <li>
                <a href="/llms.txt">llms.txt</a>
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
  );
}
