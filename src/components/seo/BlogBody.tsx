import Link from "next/link";
import type { ReactNode } from "react";

/** Minimal markdown-ish renderer for blog body lines (## headings + [links](/path)). */
export function BlogBody({ lines }: { lines: string[] }) {
  return (
    <div className="space-y-4 text-base leading-relaxed text-ink-secondary">
      {lines.map((line, i) => {
        if (line.startsWith("## ")) {
          return (
            <h2
              key={i}
              className="pt-4 text-xl font-semibold tracking-tight text-ink"
            >
              {line.slice(3)}
            </h2>
          );
        }
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    const href = match[2];
    const label = match[1];
    if (href.startsWith("/")) {
      parts.push(
        <Link
          key={key++}
          href={href}
          className="font-medium text-teal hover:underline"
        >
          {label}
        </Link>,
      );
    } else {
      parts.push(
        <a
          key={key++}
          href={href}
          className="font-medium text-teal hover:underline"
          rel="noopener noreferrer"
        >
          {label}
        </a>,
      );
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
