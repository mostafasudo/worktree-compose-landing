import { README_RAW, buildLlmsFullTxt } from "../lib/llms";

// The README in the tool repo is the documentation, so this file follows it:
// fetched at build time and refreshed daily. A failed fetch throws, which
// fails the build or keeps serving the last good copy, never an empty file.
export const revalidate = 86400;

export async function GET() {
  const res = await fetch(README_RAW, { next: { revalidate } });
  if (!res.ok) throw new Error(`README fetch failed: ${res.status} ${README_RAW}`);
  return new Response(buildLlmsFullTxt(await res.text()), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      // Same text as the README on GitHub; keep it out of search results.
      "X-Robots-Tag": "noindex",
    },
  });
}
