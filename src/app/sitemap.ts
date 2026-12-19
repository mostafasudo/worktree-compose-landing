import type { MetadataRoute } from "next";
import { SITE } from "./lib/llms";
import { SECTION_KEYS, allPages, href, pagesIn } from "./lib/pages";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = allPages();
  const newest = (list: { updated: string }[]) =>
    new Date(list.map((p) => p.updated).sort().at(-1) ?? "2026-12-19");
  return [
    { url: `${SITE}/`, lastModified: newest(pages), changeFrequency: "weekly", priority: 1 },
    ...SECTION_KEYS.filter((s) => pagesIn(s).length).map((s) => ({
      url: `${SITE}/${s}`,
      lastModified: newest(pagesIn(s)),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...pages.map((p) => ({
      url: `${SITE}${href(p)}`,
      lastModified: new Date(p.updated),
      changeFrequency: "monthly" as const,
      priority: p.section === "guides" || p.section === "agents" ? 0.8 : 0.7,
    })),
    { url: `${SITE}/privacy`, lastModified: new Date("2026-12-19"), changeFrequency: "yearly", priority: 0.2 },
  ];
}
