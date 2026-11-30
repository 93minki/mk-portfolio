/** The subset of mdast used here; parsing stays in react-markdown's pipeline. */
export interface MarkdownNode {
  type: string;
  depth?: number;
  value?: string;
  alt?: string | null;
  children?: MarkdownNode[];
  data?: { hName?: string; hProperties?: Record<string, unknown> };
}

export interface TocHeading { id: string; text: string }
export interface MarkdownSection { heading?: TocHeading; children: MarkdownNode[] }

export function headingText(node: MarkdownNode): string {
  if (node.type === "html") return "";
  if (node.type === "image" || node.type === "imageReference") return node.alt ?? "";
  if (node.type === "break") return " ";
  return node.children?.map(headingText).join("") ?? node.value ?? "";
}

export function slugifyHeading(text: string): string {
  return text.normalize("NFC").toLowerCase().trim()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "")
    .replace(/[\s_-]+/g, "-").replace(/^-|-$/g, "") || "section";
}

/** Includes H1 because it renders as H2, and nested headings actually rendered by Markdown. */
export function extractTocHeadings(tree: MarkdownNode): TocHeading[] {
  const used = new Set<string>();
  const headings: TocHeading[] = [];
  function visit(node: MarkdownNode) {
    if (node.type === "heading" && (node.depth === 1 || node.depth === 2)) {
      const text = headingText(node).replace(/\s+/g, " ").trim();
      const base = `section-${slugifyHeading(text)}`;
      let id = base;
      let suffix = 2;
      while (used.has(id)) id = `${base}-${suffix++}`;
      used.add(id);
      headings.push({ id, text });
    }
    node.children?.forEach(visit);
  }
  visit(tree);
  return headings;
}

/** Split AST nodes, not lines: fences, setext headings and reference definitions stay valid. */
export function splitMarkdownSections(tree: MarkdownNode): MarkdownSection[] {
  const headings = extractTocHeadings(tree);
  const sections: MarkdownSection[] = [];
  let headingIndex = 0;
  for (const child of tree.children ?? []) {
    const childHeadings = extractTocHeadings(child);
    if (child.type === "heading" && (child.depth === 1 || child.depth === 2)) {
      sections.push({ heading: headings[headingIndex], children: [] });
    }
    if (!sections.length) sections.push({ children: [] });
    sections[sections.length - 1].children.push(child);
    headingIndex += childHeadings.length;
  }
  return sections;
}

export function diagramSectionIndex(sections: MarkdownSection[], section?: string): number {
  const match = section?.trim() ? sections.findIndex(item =>
    extractTocHeadings({ type: "root", children: item.children }).some(heading => heading.text === section.trim())
  ) : -1;
  if (match !== -1) return match;
  const firstHeading = sections.findIndex(item => item.heading);
  return firstHeading === -1 ? 0 : firstHeading;
}

/** Additional restriction AFTER react-markdown's unchanged default URL transform. */
export function safeMarkdownUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const url = value.trim();
  if ([...url].some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127 || char === "\\")) return undefined;
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(url);
  if (scheme && !["http", "https", "mailto"].includes(scheme[1].toLowerCase())) return undefined;
  return url || undefined;
}
