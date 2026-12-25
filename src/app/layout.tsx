import type { Metadata, Viewport } from "next";
import "./globals.css";
import { REPO, SITE } from "./lib/llms";

// JetBrains Mono is only used inside <pre>/<code>. taste-skill-ignore
const FONTS = // taste-skill-ignore
  "https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500&family=JetBrains+Mono:wght@400;500&display=swap";
const TITLE = "worktree-compose (wtc): a Docker Compose stack per git worktree";
const DESCRIPTION =
  "Docker Compose for git worktrees: every worktree gets its own database, so one branch's migrations don't break the others, plus its own ports and containers. Zero config, from the compose file you already have, with an MCP server for AI agents.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.worktree-compose.com"),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "worktree-compose",
  authors: [{ name: "mostafasudo", url: "https://github.com/mostafasudo" }],
  creator: "mostafasudo",
  keywords: [
    "git worktree",
    "docker compose",
    "database per git worktree",
    "database migrations",
    "port isolation",
    "parallel development",
    "AI agents",
    "MCP server",
    "Podman",
    "OrbStack",
    "Kiri",
    "CLI",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "worktree-compose (wtc)",
    description:
      "A database per git worktree, so one branch's migrations don't break the others. Its own Docker Compose stack, from the compose file you already have.",
    url: "/",
    siteName: "worktree-compose",
    type: "website",
    images: [
      {
        url: "/wtc-poster.png",
        width: 1920,
        height: 1080,
        alt: "worktree-compose: a database per worktree, with Docker Compose for git worktrees",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "worktree-compose (wtc)",
    description:
      "A database per git worktree, so one branch's migrations don't break the others. Its own Docker Compose stack, zero config.",
    images: ["/wtc-poster.png"],
    creator: "@mostafasudo",
  },
};

export const viewport: Viewport = {
  themeColor: "#0d1117",
  colorScheme: "dark",
};

// schema.org data for search engines and AI assistants: what wtc is, what it
// costs, what it needs and where to get it.
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: `${SITE}/`,
      name: "worktree-compose",
      description: DESCRIPTION,
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE}/#software`,
      name: "worktree-compose",
      alternateName: "wtc",
      description: DESCRIPTION,
      url: `${SITE}/`,
      image: `${SITE}/wtc-poster.png`,
      applicationCategory: "DeveloperApplication",
      applicationSubCategory: "Command-line tool",
      operatingSystem: "macOS, Linux",
      softwareRequirements:
        "Node.js 20 or newer, Git 2.17 or newer, Docker with Compose v2 or Podman",
      downloadUrl: "https://www.npmjs.com/package/worktree-compose",
      installUrl: "https://www.npmjs.com/package/worktree-compose",
      license: "https://opensource.org/licenses/MIT",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      author: { "@type": "Person", name: "mostafasudo", url: "https://github.com/mostafasudo" },
      sameAs: [REPO, "https://www.npmjs.com/package/worktree-compose"],
    },
  ],
};
// `<` escaped so the JSON can never close the script tag.
const JSON_LD_HTML = JSON.stringify(JSON_LD).replace(/</g, "\\u003c");

// Content is only hidden for entrance motion once this flag is set, and the
// flag is withdrawn if the page script never takes over, so nothing stays
// invisible when JavaScript is off or fails.
const JS_FLAG = `(function(){var d=document.documentElement;d.classList.add('js');setTimeout(function(){if(!window.__wtcReveal)d.classList.remove('js')},2500)})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: JS_FLAG }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON_LD_HTML }} />
        {children}
      </body>
    </html>
  );
}
