import { Fragment, type ReactNode } from "react";

interface AssistantMarkdownProps {
  content: string;
  isEmergency?: boolean;
}

/**
 * Unescapes ONLY Markdown syntax tokens that LLMs occasionally emit with a
 * leading backslash (e.g., `\### Heading`, `\* \*\*পানিশূন্যতা:\*\*`, `\---`),
 * without blindly stripping backslashes from normal text or paths.
 */
export function normalizeEscapedMarkdown(raw: string): string {
  const normalizedLineEndings = raw.replace(/\r\n?/g, "\n");

  return normalizedLineEndings
    .split("\n")
    .map((line) => {
      let next = line;

      // Escaped leading headings: `\### Heading` -> `### Heading`
      next = next.replace(/^(\s*)\\(#{1,4})(\s+)/, "$1$2$3");

      // Escaped horizontal rules: `\---`, `\***`, `\___` -> `---`, etc.
      next = next.replace(/^(\s*)\\(-{3,}|\*{3,}|_{3,})(\s*)$/, "$1$2$3");

      // Escaped unordered list bullets: `\* item` or `\- item` -> `* item` / `- item`
      next = next.replace(/^(\s*)\\([*-])(\s+)/, "$1$2$3");

      // Escaped ordered list marker: `1\. item` or `\1. item` -> `1. item`
      next = next.replace(/^(\s*)\\?(\d+)\\(\.\s+)/, "$1$2$3");

      // Escaped inline bold/italic markers: `\*\*text\*\*` -> `**text**`
      next = next.replace(/\\\*\\\*/g, "**");
      next = next.replace(/\\([*])(?=\S|\s|$)/g, "$1");

      // CommonMark hard line break: remove a single (odd) trailing backslash
      // before a newline (including before headings, horizontal rules, or final
      // lines) while preserving escaped literal backslashes (`\\`).
      next = next.replace(/(?<!\\)((?:\\\\)*)\\[ \t\u00A0\u200B-\u200D\uFEFF]*$/, "$1");

      return next;
    })
    .join("\n");
}

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Matches inline code, bold (**...** or __...__), or single-asterisk italic (*...*).
  const tokenRegex = /(`[^`\n]+`|\*\*[^*\n]+?\*\*|__[^_\n]+?__|\*[^*\n]+?\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIndex = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${partIndex++}`;

    if (token.startsWith("`") && token.endsWith("`") && token.length >= 2) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-[#eef4ff] px-1.5 py-0.5 font-mono text-[0.92em] text-navy"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (
      ((token.startsWith("**") && token.endsWith("**")) ||
        (token.startsWith("__") && token.endsWith("__"))) &&
      token.length > 4
    ) {
      nodes.push(
        <strong key={key} className="font-bold">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else {
      nodes.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

/**
 * Pure React Markdown renderer for AI assistant messages.
 * Never uses dangerouslySetInnerHTML, keeping Bengali/English Unicode safe and
 * eliminating XSS risk. User messages must NOT use this component.
 */
export default function AssistantMarkdown({ content, isEmergency = false }: AssistantMarkdownProps) {
  const normalized = normalizeEscapedMarkdown(content);
  const lines = normalized.split("\n");
  const blocks: ReactNode[] = [];

  let i = 0;
  let blockIndex = 0;

  while (i < lines.length) {
    const rawLine = lines[i] ?? "";
    const trimmed = rawLine.trim();

    if (trimmed.length === 0) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr
          key={`hr-${blockIndex++}`}
          className={isEmergency ? "my-2.5 border-red-200" : "my-2.5 border-[#dbe7ff]"}
        />,
      );
      i += 1;
      continue;
    }

    // Headings (# .. ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1]?.length ?? 3;
      const headingText = headingMatch[2] ?? "";
      const key = `h-${blockIndex++}`;
      const sizeClass =
        level === 1
          ? "text-[15px] font-extrabold"
          : level === 2
            ? "text-[14px] font-extrabold"
            : "text-[13px] font-bold";
      const colorClass = isEmergency ? "text-red-950" : "text-navy-deep";

      blocks.push(
        <h3 key={key} className={`mt-2 first:mt-0 ${sizeClass} ${colorClass}`}>
          {renderInlineMarkdown(headingText, key)}
        </h3>,
      );
      i += 1;
      continue;
    }

    // Unordered list (-, *, •)
    if (/^(?:[*-]|•)\s+/.test(trimmed)) {
      const items: ReactNode[] = [];
      const listKey = `ul-${blockIndex++}`;
      let itemIndex = 0;

      while (i < lines.length) {
        const currentTrimmed = (lines[i] ?? "").trim();
        const bulletMatch = /^(?:[*-]|•)\s+(.+)$/.exec(currentTrimmed);
        if (!bulletMatch) break;
        const itemText = bulletMatch[1] ?? "";
        const itemKey = `${listKey}-${itemIndex++}`;
        items.push(
          <li key={itemKey} className="leading-relaxed">
            {renderInlineMarkdown(itemText, itemKey)}
          </li>,
        );
        i += 1;
      }

      blocks.push(
        <ul key={listKey} className="list-disc space-y-1 pl-5">
          {items}
        </ul>,
      );
      continue;
    }

    // Ordered list (1., 2., ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: ReactNode[] = [];
      const listKey = `ol-${blockIndex++}`;
      let itemIndex = 0;

      while (i < lines.length) {
        const currentTrimmed = (lines[i] ?? "").trim();
        const orderedMatch = /^\d+\.\s+(.+)$/.exec(currentTrimmed);
        if (!orderedMatch) break;
        const itemText = orderedMatch[1] ?? "";
        const itemKey = `${listKey}-${itemIndex++}`;
        items.push(
          <li key={itemKey} className="leading-relaxed">
            {renderInlineMarkdown(itemText, itemKey)}
          </li>,
        );
        i += 1;
      }

      blocks.push(
        <ol key={listKey} className="list-decimal space-y-1 pl-5">
          {items}
        </ol>,
      );
      continue;
    }

    // Regular paragraph (preserve soft line breaks inside a paragraph block)
    const paragraphLines: string[] = [];
    const pKey = `p-${blockIndex++}`;

    while (i < lines.length) {
      const currentRaw = lines[i] ?? "";
      const currentTrimmed = currentRaw.trim();
      if (
        currentTrimmed.length === 0 ||
        /^(?:-{3,}|\*{3,}|_{3,})$/.test(currentTrimmed) ||
        /^#{1,4}\s+/.test(currentTrimmed) ||
        /^(?:[*-]|•)\s+/.test(currentTrimmed) ||
        /^\d+\.\s+/.test(currentTrimmed)
      ) {
        break;
      }
      paragraphLines.push(currentRaw);
      i += 1;
    }

    blocks.push(
      <p key={pKey} className="leading-relaxed">
        {paragraphLines.map((pLine, lineIdx) => (
          <Fragment key={`${pKey}-l-${lineIdx}`}>
            {lineIdx > 0 && <br />}
            {renderInlineMarkdown(pLine, `${pKey}-l-${lineIdx}`)}
          </Fragment>
        ))}
      </p>,
    );
  }

  return <div className="space-y-2 break-words">{blocks}</div>;
}
