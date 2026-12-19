import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";
import { breadcrumbs, ld } from "../lib/jsonld";
import { SECTIONS, SECTION_KEYS, href, isSection, pagesIn } from "../lib/pages";

export const dynamicParams = false;

export function generateStaticParams() {
  return SECTION_KEYS.filter((s) => pagesIn(s).length).map((section) => ({ section }));
}

type Props = { params: Promise<{ section: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  if (!isSection(section)) return {};
  const s = SECTIONS[section];
  return {
    title: `${s.title} | worktree-compose`,
    description: s.blurb,
    alternates: { canonical: `/${section}` },
  };
}

export default async function SectionPage({ params }: Props) {
  const { section } = await params;
  if (!isSection(section)) notFound();
  const s = SECTIONS[section];
  const pages = pagesIn(section);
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
          <h1>{s.title}</h1>
          <p>{s.blurb}</p>
          <ul className="doc-index">
            {pages.map((p) => (
              <li key={p.slug}>
                <Link href={href(p)}>{p.title}</Link>
                <p>{p.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ld({
            "@context": "https://schema.org",
            "@graph": [
              breadcrumbs([
                { name: "worktree-compose", path: "/" },
                { name: s.title, path: `/${section}` },
              ]),
            ],
          }),
        }}
      />
      <SiteFooter />
    </>
  );
}
