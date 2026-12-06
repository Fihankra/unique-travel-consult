import Link from "next/link";
import type { ReactNode } from "react";

// A small, safe Markdown renderer for blog posts written in the admin. It builds React
// elements (never raw HTML) and supports headings, paragraphs, lists, quotes, bold,
// italics and links.

type Block =
  | { type: "h"; level: 2 | 3; text: string }
  | { type: "p"; text: string }
  | { type: "quote"; text: string }
  | { type: "ul" | "ol"; items: string[] };

function parseBlocks(src: string): Block[] {
  const blocks: Block[] = [];
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      blocks.push({ type: "h", level: h[1].length >= 3 ? 3 : 2, text: h[2] });
      i++;
      continue;
    }
    const list = /^\s*([-*]|\d+[.)])\s+/.exec(line);
    if (list) {
      const ordered = /\d/.test(list[1]);
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*]|\d+[.)])\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*]|\d+[.)])\s+/, ""));
        i++;
      }
      blocks.push({ type: ordered ? "ol" : "ul", items });
      continue;
    }
    if (line.startsWith(">")) {
      const parts: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) parts.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push({ type: "quote", text: parts.join(" ") });
      continue;
    }
    const parts: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|>|\s*([-*]|\d+[.)])\s)/.test(lines[i])) parts.push(lines[i++].trim());
    blocks.push({ type: "p", text: parts.join(" ") });
  }
  return blocks;
}

const safeHref = (href: string) => /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(href);

function inline(text: string, keyPrefix = ""): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|_([^_]+)_/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyPrefix}${n++}`;
    if (m[1] !== undefined) {
      const href = m[2];
      if (!safeHref(href)) out.push(m[1]);
      else if (href.startsWith("/")) out.push(<Link key={key} href={href}>{m[1]}</Link>);
      else out.push(<a key={key} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">{m[1]}</a>);
    } else if (m[3] !== undefined) out.push(<strong key={key}>{m[3]}</strong>);
    else out.push(<em key={key}>{m[4] ?? m[5]}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source }: { source: string }) {
  return (
    <div className="grid gap-5 text-lg leading-relaxed [&_a]:font-semibold [&_a]:text-ink [&_a]:underline [&_a]:decoration-brand [&_a]:decoration-2 [&_a]:underline-offset-4 [&_strong]:text-ink">
      {parseBlocks(source).map((b, i) => {
        switch (b.type) {
          case "h":
            return b.level === 2 ? <h2 key={i} className="mt-4 text-2xl font-extrabold">{inline(b.text)}</h2> : <h3 key={i} className="mt-2 text-xl font-bold">{inline(b.text)}</h3>;
          case "ul":
          case "ol": {
            const Tag = b.type;
            return (
              <Tag key={i} className={`grid gap-2 pl-6 ${b.type === "ul" ? "list-disc" : "list-decimal"} marker:text-brand-dark`}>
                {b.items.map((it, j) => <li key={j}>{inline(it, `${j}-`)}</li>)}
              </Tag>
            );
          }
          case "quote":
            return <blockquote key={i} className="border-l-4 border-brand pl-5 italic text-ink">{inline(b.text)}</blockquote>;
          default:
            return <p key={i}>{inline(b.text)}</p>;
        }
      })}
    </div>
  );
}
