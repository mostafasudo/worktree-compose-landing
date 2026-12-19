import { DOCS_RAW, buildLlmsFullTxt } from "../lib/llms";
import { allPages } from "../lib/pages";

// The tool repo's docs/README.md is the full documentation, so this file follows it:
// fetched at build time and refreshed daily. A failed fetch throws, which
// fails the build or keeps serving the last good copy, never an empty file.
export const revalidate = 86400;

export async function GET() {
  const res = await fetch(DOCS_RAW, { next: { revalidate } });
  if (!res.ok) throw new Error(`Docs fetch failed: ${res.status} ${DOCS_RAW}`);
  return new Response(buildLlmsFullTxt(await res.text(), allPages().filter((p) => p.section !== "docs")), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      // Same text as the docs on GitHub; keep it out of search results.
      "X-Robots-Tag": "noindex",
    },
  });
}
