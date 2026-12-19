import { SITE } from "../../lib/llms";
import { homeMarkdown } from "../../lib/pages";

// /index.md is rewritten here: the home page as markdown.
export const dynamic = "force-static";

export function GET() {
  return new Response(homeMarkdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "X-Robots-Tag": "noindex",
      Link: `<${SITE}/>; rel="canonical"`,
    },
  });
}
