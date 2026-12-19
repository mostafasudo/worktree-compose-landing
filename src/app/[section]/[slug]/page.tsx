import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "../../components/Markdown";
import { SiteFooter, SiteHeader } from "../../components/SiteChrome";
import { breadcrumbs, faqPage, ld } from "../../lib/jsonld";
import { SITE } from "../../lib/llms";
import { SECTIONS, allPages, getPage, href, isSection, pagesIn } from "../../lib/pages";

export const dynamicParams = false;

export function generateStaticParams() {
  return allPages().map((p) => ({ section: p.section, slug: p.slug }));
}

type Props = { params: Promise<{ section: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section, slug } = await params;
  const page = getPage(section, slug);
  if (!page) return {};
  const path = href(page);
  return {
    title: `${page.title} | worktree-compose`,
    description: page.description,
    alternates: { canonical: path, types: { "text/markdown": `${path}.md` } },
    openGraph: { title: page.title, description: page.description, url: path, type: "article" },
    twitter: { card: "summary_large_image", title: page.title, description: page.description },
  };
}

export default async function GuidePage({ params }: Props) {
  const { section, slug } = await params;
  const page = getPage(section, slug);
  if (!page || !isSection(section)) notFound();
  const path = href(page);
  const url = `${SITE}${path}`;
  const sec = SECTIONS[section];
  const graph: unknown[] = [
    {
      "@type": "TechArticle",
      "@id": `${url}#article`,
      headline: page.h1,
      description: page.description,
      url,
      dateModified: page.updated,
      inLanguage: "en",
      author: { "@type": "Person", name: "mostafasudo", url: "https://github.com/mostafasudo" },
      about: { "@id": `${SITE}/#software` },
      isPartOf: { "@id": `${SITE}/#website` },
    },
    breadcrumbs([
      { name: "worktree-compose", path: "/" },
      { name: sec.title, path: `/${section}` },
      { name: page.title, path },
    ]),
  ];
  if (page.faq.length) graph.push(faqPage(page.faq, url));
  const related = pagesIn(section).filter((p) => p.slug !== slug);

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="wrap doc-wrap">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">worktree-compose</Link>
          <span aria-hidden="true"> / </span>
          <Link href={`/${section}`}>{sec.title}</Link>
        </nav>
        <article className="doc">
          <h1>{page.h1}</h1>
          <Markdown blocks={page.blocks} />
          <p className="doc-meta">
            Updated {page.updated}. Also as <a href={`${path}.md`}>markdown</a>.{" "}
            <a href="https://github.com/mostafasudo/worktree-compose-landing/tree/main/content" className="link" target="_blank" rel="noopener noreferrer">
              Edit on GitHub
            </a>
          </p>
        </article>
        {related.length ? (
          <aside className="doc-related" aria-labelledby="related-h">
            <h2 id="related-h">More {sec.title.toLowerCase()}</h2>
            <ul>
              {related.map((p) => (
                <li key={p.slug}>
                  <Link href={href(p)}>{p.title}</Link>
                </li>
              ))}
            </ul>
          </aside>
        ) : null}
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: ld({ "@context": "https://schema.org", "@graph": graph }) }}
      />
      <SiteFooter />
    </>
  );
}
