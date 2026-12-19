import { SITE } from "./llms";

/** JSON for a <script type="application/ld+json">, with `<` escaped so it can never close the tag. */
export const ld = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export function faqPage(faq: { q: string; a: string }[], url: string) {
  return {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, n) => ({
      "@type": "ListItem",
      position: n + 1,
      name: it.name,
      item: `${SITE}${it.path}`,
    })),
  };
}
