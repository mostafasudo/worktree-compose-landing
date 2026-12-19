import { SITE } from "../../../lib/llms";
import { allPages, getPage, href } from "../../../lib/pages";

// /<section>/<slug>.md is rewritten here (next.config.ts): the page as
// markdown, for agents and anyone who wants the source.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return allPages().map((p) => ({ section: p.section, slug: p.slug }));
}

export async function GET(_: Request, { params }: { params: Promise<{ section: string; slug: string }> }) {
  const { section, slug } = await params;
  const page = getPage(section, slug);
  if (!page) return new Response("Not found", { status: 404 });
  const body = `# ${page.h1}\n\n> ${page.description}\n\nSource: ${SITE}${href(page)}\n\n${page.body}`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // The HTML page is the one to rank; this is its twin for agents.
      "X-Robots-Tag": "noindex",
      Link: `<${SITE}${href(page)}>; rel="canonical"`,
    },
  });
}
