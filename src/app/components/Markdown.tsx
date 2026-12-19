import type { ReactNode } from "react";
import type { Block, Inline } from "../lib/markdown";
import { CopyButton } from "./CopyButton";

function inline(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, k) => {
    if (n.t === "text") return n.v;
    if (n.t === "code") return <code key={k}>{n.v}</code>;
    if (n.t === "strong") return <strong key={k}>{inline(n.c)}</strong>;
    const external = /^https?:\/\//.test(n.href);
    return (
      <a
        key={k}
        href={n.href}
        className="link"
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {inline(n.c)}
      </a>
    );
  });
}

const SHELL = new Set(["bash", "sh", "shell", "console", ""]);

export function Markdown({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, k) => {
        switch (b.t) {
          case "h":
            return b.level === 2 ? (
              <h2 key={k} id={b.id}>
                {inline(b.c)}
              </h2>
            ) : (
              <h3 key={k} id={b.id}>
                {inline(b.c)}
              </h3>
            );
          case "p":
            return <p key={k}>{inline(b.c)}</p>;
          case "quote":
            return <blockquote key={k}>{inline(b.c)}</blockquote>;
          case "ul":
            return (
              <ul key={k}>
                {b.items.map((it, n) => (
                  <li key={n}>{inline(it)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={k}>
                {b.items.map((it, n) => (
                  <li key={n}>{inline(it)}</li>
                ))}
              </ol>
            );
          case "table":
            return (
              <div key={k} className="doc-table">
                <table>
                  <thead>
                    <tr>
                      {b.head.map((c, n) => (
                        <th key={n} scope="col">
                          {inline(c)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, n) => (
                      <tr key={n}>
                        {r.map((c, m) => (
                          <td key={m}>{inline(c)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "code": {
            // The copy button takes the commands, not the comments after them.
            const copy = SHELL.has(b.lang)
              ? b.v
                  .split("\n")
                  .filter((l) => l.trim() && !l.trim().startsWith("#"))
                  .map((l) => l.replace(/\s+#\s.*$/, ""))
                  .join("\n")
              : b.v;
            return (
              <div key={k} className="panel doc-code">
                <div className="panel-bar">
                  <code>{b.lang || "shell"}</code>
                  <CopyButton text={copy} label="Copy the code" />
                </div>
                <pre>
                  <code>{b.v}</code>
                </pre>
              </div>
            );
          }
        }
      })}
    </>
  );
}
