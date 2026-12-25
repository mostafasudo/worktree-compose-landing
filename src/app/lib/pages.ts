/*
 * The guides, agent and stack pages, comparisons and command docs: markdown
 * files in content/<section>/<slug>.md, read at build time. Each one answers
 * a question people search for, in its first sentence.
 */
import fs from "node:fs";
import path from "node:path";
import { type Doc, faqOf, parseDoc } from "./markdown";

export const SECTIONS = {
  guides: { title: "Guides", blurb: "Docker Compose and git worktrees: the errors, the fixes and the commands." },
  agents: { title: "AI coding agents", blurb: "One Docker Compose stack per worktree for each agent tool that runs in git worktrees." },
  stacks: { title: "Stacks", blurb: "A database and app stack per git worktree, by framework." },
  compare: { title: "Comparisons", blurb: "worktree-compose next to the other ways to run several stacks side by side." },
  docs: { title: "Commands", blurb: "Every wtc command, its flags and what it does to your data." },
} as const;
export type Section = keyof typeof SECTIONS;
export const SECTION_KEYS = Object.keys(SECTIONS) as Section[];

export type Page = Doc & {
  section: Section;
  slug: string;
  title: string;
  description: string;
  h1: string;
  updated: string;
  order: number;
  faq: { q: string; a: string }[];
};

const ROOT = path.join(process.cwd(), "content");

let cache: Page[] | null = null;
export function allPages(): Page[] {
  if (cache) return cache;
  const out: Page[] = [];
  for (const section of SECTION_KEYS) {
    const dir = path.join(ROOT, section);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
      const doc = parseDoc(fs.readFileSync(path.join(dir, f), "utf8"));
      const slug = f.replace(/\.md$/, "");
      out.push({
        ...doc,
        section,
        slug,
        title: doc.meta.title,
        description: doc.meta.description,
        h1: doc.meta.h1 || doc.meta.title,
        updated: doc.meta.updated || "2026-12-19",
        order: Number(doc.meta.order ?? 50),
        faq: faqOf(doc.blocks),
      });
    }
  }
  out.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
  cache = out;
  return out;
}

export const pagesIn = (section: Section) => allPages().filter((p) => p.section === section);
export const getPage = (section: string, slug: string) =>
  allPages().find((p) => p.section === section && p.slug === slug);
export const isSection = (s: string): s is Section => s in SECTIONS;
export const href = (p: { section: string; slug: string }) => `/${p.section}/${p.slug}`;

/** The home page for agents, served at /index.md: the same sections, with the detail the page leaves to the guides. */
export const homeMarkdown = () => fs.readFileSync(path.join(ROOT, "index.md"), "utf8");
