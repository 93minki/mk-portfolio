import MetricTiles from "~/components/ui/MetricTiles";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Achievement, Diagram } from "~/lib/portfolio/parsers";
import { diagramSectionIndex, extractTocHeadings, safeMarkdownUrl, splitMarkdownSections, type MarkdownNode, type TocHeading } from "~/lib/portfolio/markdown";
import ProjectImage from "./ProjectImage";
import TableOfContents from "./TableOfContents";
import TechnicalDiagram from "./TechnicalDiagram";

/** One parser pass retains cross-section reference links and GFM footnotes. */
function remarkProjectArticle({ diagrams, extraHeadings }: { diagrams: Diagram[]; extraHeadings: TocHeading[] }) {
  return (tree: MarkdownNode) => {
    const headings = extractTocHeadings(tree);
    const sections = splitMarkdownSections(tree);
    const resultIndex = sections.findIndex(section => section.children[0]?.type === "heading" && section.children[0].depth === 2 && section.heading?.text.includes("결과"));
    let index = 0;
    function assignHeadings(node: MarkdownNode) {
      if (node.type === "heading") {
        if (node.depth === 1 || node.depth === 2) {
          node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id: headings[index++].id } };
          node.depth = 2;
        } else if ((node.depth ?? 0) > 4) node.depth = 4;
      }
      node.children?.forEach(assignHeadings);
    }
    assignHeadings(tree);
    if (!sections.length && diagrams.length) sections.push({ children: [] });
    const sectionNodes = sections.map((section, sectionIndex): MarkdownNode => ({
      type: "projectSection",
      data: { hName: "section", hProperties: { className: "project-section", ...(section.heading ? { "aria-labelledby": section.heading.id } : {}) } },
      children: [
        ...section.children.flatMap((child, childIndex) => sectionIndex === resultIndex && childIndex === 0 ? [child, { type: "projectMetrics", data: { hName: "div", hProperties: { "data-metrics": "true" } }, children: [] }] : [child]),
        ...diagrams.flatMap((diagram, diagramIndex): MarkdownNode[] => diagramSectionIndex(sections, diagram.section) === sectionIndex ? [{
          type: "projectDiagram", data: { hName: "figure", hProperties: { "data-diagram": diagramIndex } }, children: [],
        }] : []),
      ],
    }));
    if (resultIndex === -1) sectionNodes.push({ type: "projectMetrics", data: { hName: "div", hProperties: { "data-metrics": "true" } }, children: [] });
    tree.children = [
      ...(headings.length >= 4 ? [{ type: "projectToc", data: { hName: "nav", hProperties: { "data-headings": JSON.stringify([...headings, ...extraHeadings]) } }, children: [] }] : []),
      { type: "projectBody", data: { hName: "div", hProperties: { className: "project-prose project-article-body min-w-0 w-full max-w-[800px]" } }, children: sectionNodes },
    ];
  };
}

const components: Components = {
  a: ({ href, children }) => {
    const safeHref = safeMarkdownUrl(href);
    if (!safeHref) return <span>{children}</span>;
    const external = /^(https?:)?\/\//i.test(safeHref);
    return <a href={safeHref} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>{children}</a>;
  },
  img: ({ src, alt }) => {
    const safeSrc = safeMarkdownUrl(src);
    return <ProjectImage key={src} src={safeSrc && !/^mailto:/i.test(safeSrc) ? safeSrc : undefined} alt={alt || "본문 이미지"} className="my-4 h-auto max-w-full rounded-lg bg-surface-subtle" />;
  },
  pre: ({ children }) => <div className="my-4 max-w-full overflow-x-auto rounded-lg border border-border bg-surface-subtle p-4" role="region" aria-label="코드 블록"><pre>{children}</pre></div>,
  table: ({ children }) => <div className="my-4 max-w-full overflow-x-auto rounded-lg border border-border" role="region" aria-label="본문 표"><table>{children}</table></div>,
  nav: ({ node }) => <TableOfContents headings={JSON.parse(String(node?.properties["data-headings"])) as TocHeading[]} />,
};

export default function ProjectArticle({ body, format, diagrams, extraHeadings = [], achievements = [] }: { body: string; format: string; diagrams: Diagram[]; extraHeadings?: TocHeading[]; achievements?: Achievement[] }) {
  if (format !== "markdown") return <div className="project-article-body max-w-[800px] text-base leading-7 text-muted-foreground">
    {body && <div className="space-y-4">{body.split(/\n\s*\n/).map((paragraph, index) => <p key={index} className="whitespace-pre-line wrap-anywhere">{paragraph.trim()}</p>)}</div>}
    {diagrams.map((diagram, index) => <TechnicalDiagram key={index} diagram={diagram} />)}
    <MetricTiles achievements={achievements} />
  </div>;

  return <Markdown remarkPlugins={[remarkGfm, [remarkProjectArticle, { diagrams, extraHeadings }]]} skipHtml components={{
      ...components,
      div: ({ node, children, ...props }) => node?.properties["data-metrics"] ? (achievements.length ? <div className="mb-6"><MetricTiles achievements={achievements} /></div> : null) : <div {...props}>{children}</div>,
      figure: ({ node }) => {
        const diagram = diagrams[Number(node?.properties["data-diagram"])];
        return diagram ? <TechnicalDiagram diagram={diagram} /> : null;
      },
    }}>{body}</Markdown>;
}
