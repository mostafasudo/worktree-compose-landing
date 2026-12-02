import type { MetadataRoute } from "next";
import { SITE } from "./lib/llms";

// Everything is public, for search engines and AI crawlers alike.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
