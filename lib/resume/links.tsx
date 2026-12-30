import type { ReactNode } from "react";

export function sanitizeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) return trimmed;
  if (/^(mailto:|tel:)/i.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    // Convenience: treat bare domains like "github.com/user" as https
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return null;
  }
}

/**
 * Safely renders inline links within resume text without dangerouslySetInnerHTML.
 * Supports:
 *   - Markdown links: [Label](https://example.com)
 *   - Simple HTML anchor tags: <a href="https://example.com">Label</a>
 *   - Bold text: **bold**
 *   - Bare URLs: https://example.com
 */
export function renderFormattedText(
  input: string | null | undefined,
  linkClassName = "underline decoration-neutral-500 underline-offset-[2px] hover:decoration-black",
): ReactNode[] {
  if (!input) return [];

  // Tokenize markdown links, simple <a> tags, **bold**, and bare http(s) URLs.
  const tokenRegex =
    /\[([^\]]+)\]\(([^)\s]+)\)|<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>|\*\*([^*]+)\*\*|(https?:\/\/[^\s)<>]+)/gi;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(input.slice(lastIndex, match.index));
    }

    const mdLabel = match[1];
    const mdUrl = match[2];
    const htmlUrl = match[3];
    const htmlLabel = match[4];
    const boldText = match[5];
    const bareUrl = match[6];

    if (mdLabel !== undefined && mdUrl !== undefined) {
      const safe = sanitizeUrl(mdUrl);
      if (safe) {
        nodes.push(
          <a
            key={`lnk-${keyIdx++}`}
            href={safe}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClassName}
          >
            {mdLabel}
          </a>,
        );
      } else {
        nodes.push(mdLabel);
      }
    } else if (htmlUrl !== undefined && htmlLabel !== undefined) {
      const safe = sanitizeUrl(htmlUrl);
      if (safe) {
        nodes.push(
          <a
            key={`lnk-${keyIdx++}`}
            href={safe}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClassName}
          >
            {htmlLabel}
          </a>,
        );
      } else {
        nodes.push(htmlLabel);
      }
    } else if (boldText !== undefined) {
      nodes.push(
        <strong key={`bld-${keyIdx++}`} className="font-semibold">
          {boldText}
        </strong>,
      );
    } else if (bareUrl !== undefined) {
      const safe = sanitizeUrl(bareUrl);
      if (safe) {
        nodes.push(
          <a
            key={`lnk-${keyIdx++}`}
            href={safe}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClassName}
          >
            {bareUrl}
          </a>,
        );
      } else {
        nodes.push(bareUrl);
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < input.length) {
    nodes.push(input.slice(lastIndex));
  }

  return nodes;
}

export function stripHtmlToMarkdownLinks(text: string): string {
  return text.replace(
    /<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
    (_, href: string, label: string) => `[${label.trim()}](${href.trim()})`,
  );
}
