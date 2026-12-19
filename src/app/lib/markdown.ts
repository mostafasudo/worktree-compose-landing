/*
 * A small markdown reader for the guides in content/: headings, paragraphs,
 * fenced code, lists, tables, links, inline code and bold. Enough for docs
 * written by hand, with no dependency, and the same source is served as
 * plain markdown at <page>.md. Imports nothing, so tests load it directly.
 */

export type Inline =
  | { t: "text"; v: string }
  | { t: "code"; v: string }
  | { t: "strong"; c: Inline[] }
  | { t: "link"; href: string; c: Inline[] };

export type Block =
  | { t: "h"; level: 2 | 3; id: string; c: Inline[]; raw: string }
  | { t: "p"; c: Inline[] }
  | { t: "code"; lang: string; v: string }
  | { t: "ul" | "ol"; items: Inline[][] }
  | { t: "table"; head: Inline[][]; rows: Inline[][][] }
  | { t: "quote"; c: Inline[] };

export type Doc = {
  meta: Record<string, string>;
  body: string;
  blocks: Block[];
};

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/`/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  let i = 0;
  let text = "";
  const flush = () => {
    if (text) out.push({ t: "text", v: text });
    text = "";
  };
  while (i < s.length) {
    const ch = s[i];
    if (ch === "`") {
      const end = s.indexOf("`", i + 1);
      if (end > i) {
        flush();
        out.push({ t: "code", v: s.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (ch === "*" && s[i + 1] === "*") {
      const end = s.indexOf("**", i + 2);
      if (end > i) {
        flush();
        out.push({ t: "strong", c: parseInline(s.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }
    if (ch === "[") {
      const close = findClose(s, i);
      if (close > i && s[close + 1] === "(") {
        const paren = s.indexOf(")", close + 2);
        if (paren > close) {
          flush();
          out.push({ t: "link", href: s.slice(close + 2, paren), c: parseInline(s.slice(i + 1, close)) });
          i = paren + 1;
          continue;
        }
      }
    }
    text += ch;
    i++;
  }
  flush();
  return out;
}

/** The `]` that closes the `[` at `open`, skipping inline code. */
function findClose(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "`") {
      const end = s.indexOf("`", i + 1);
      if (end > i) i = end;
      continue;
    }
    if (s[i] === "[") depth++;
    if (s[i] === "]" && --depth === 0) return i;
  }
  return -1;
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((c) => parseInline(c.trim().replace(/\\\|/g, "|")));

export function parseBlocks(md: string): Block[] {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = line.match(/^```(\S*)/);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) body.push(lines[i++]);
      i++;
      blocks.push({ t: "code", lang: fence[1] || "", v: body.join("\n") });
      continue;
    }
    const h = line.match(/^(#{2,3}) (.+)$/);
    if (h) {
      blocks.push({ t: "h", level: h[1].length as 2 | 3, id: slugify(h[2]), c: parseInline(h[2]), raw: h[2] });
      i++;
      continue;
    }
    if (/^\|/.test(line) && /^\|[\s:|-]+\|?\s*$/.test(lines[i + 1] ?? "")) {
      const head = cells(line);
      i += 2;
      const rows: Inline[][][] = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(cells(lines[i++]));
      blocks.push({ t: "table", head, rows });
      continue;
    }
    const li = line.match(/^(-|\d+\.) (.*)$/);
    if (li) {
      const ordered = li[1] !== "-";
      const items: string[] = [];
      while (i < lines.length) {
        const m = lines[i].match(/^(-|\d+\.) (.*)$/);
        if (m && (m[1] !== "-") === ordered) items.push(m[2]);
        else if (/^ {2,}\S/.test(lines[i]) && items.length) items[items.length - 1] += " " + lines[i].trim();
        else break;
        i++;
      }
      blocks.push({ t: ordered ? "ol" : "ul", items: items.map(parseInline) });
      continue;
    }
    if (line.startsWith("> ")) {
      const q: string[] = [];
      while (i < lines.length && lines[i].startsWith("> ")) q.push(lines[i++].slice(2));
      blocks.push({ t: "quote", c: parseInline(q.join(" ")) });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(```|#{2,3} |\||(-|\d+\.) |> )/.test(lines[i])
    )
      para.push(lines[i++].trim());
    blocks.push({ t: "p", c: parseInline(para.join(" ")) });
  }
  return blocks;
}

/** `---` front matter of `key: value` lines, then the body. */
export function parseDoc(src: string): Doc {
  const m = src.match(/^---\n([\s\S]*?)\n---\n/);
  const meta: Record<string, string> = {};
  let body = src;
  if (m) {
    for (const line of m[1].split("\n")) {
      const kv = line.match(/^([a-zA-Z]+):\s*(.*)$/);
      if (kv) meta[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1");
    }
    body = src.slice(m[0].length);
  }
  return { meta, body: body.trim() + "\n", blocks: parseBlocks(body) };
}

export function plain(c: Inline[]): string {
  return c.map((n) => (n.t === "text" || n.t === "code" ? n.v : plain(n.c))).join("");
}

/** Questions under a `## FAQ` heading: each `###` and the paragraphs after it. */
export function faqOf(blocks: Block[]): { q: string; a: string }[] {
  const start = blocks.findIndex((b) => b.t === "h" && b.level === 2 && /^(FAQ|Questions)/i.test(b.raw));
  if (start < 0) return [];
  const out: { q: string; a: string }[] = [];
  for (let i = start + 1; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.t === "h" && b.level === 2) break;
    if (b.t === "h" && b.level === 3) out.push({ q: plain(b.c), a: "" });
    else if (out.length) {
      const last = out[out.length - 1];
      const text =
        b.t === "p" || b.t === "quote"
          ? plain(b.c)
          : b.t === "code"
            ? b.v
            : b.t === "ul" || b.t === "ol"
              ? b.items.map(plain).join("; ")
              : "";
      if (text) last.a = last.a ? `${last.a} ${text}` : text;
    }
  }
  return out.filter((f) => f.a);
}
