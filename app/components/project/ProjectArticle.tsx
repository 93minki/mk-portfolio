import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Diagram } from "~/lib/portfolio/parsers";
import { diagramSectionIndex, extractTocHeadings, safeMarkdownUrl, splitMarkdownSections, type MarkdownNode, type TocHeading } from "~/lib/portfolio/markdown";
import ProjectImage from "./ProjectImage";
import TableOfContents from "./TableOfContents";
import TechnicalDiagram from "./TechnicalDiagram";

/** One parser pass retains cross-section reference links and GFM footnotes. */
function remarkProjectArticle({ diagrams }: { diagrams: Diagram[] }) {
  return (tree: MarkdownNode) => {
    const headings = extractTocHeadings(tree);
    const sections = splitMarkdownSections(tree);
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
        ...section.children,
        ...diagrams.flatMap((diagram, diagramIndex): MarkdownNode[] => diagramSectionIndex(sections, diagram.section) === sectionIndex ? [{
          type: "projectDiagram", data: { hName: "figure", hProperties: { "data-diagram": diagramIndex } }, children: [],
        }] : []),
      ],
    }));
    tree.children = [
      ...(headings.length >= 3 ? [{ type: "projectToc", data: { hName: "nav", hProperties: { "data-headings": JSON.stringify(headings) } }, children: [] }] : []),
      { type: "projectBody", data: { hName: "div", hProperties: { className: "project-prose min-w-0 w-full max-w-[800px] lg:col-start-1 lg:row-start-1" } }, children: sectionNodes },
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

export default function ProjectArticle({ body, format, diagrams }: { body: string; format: string; diagrams: Diagram[] }) {
  if (format !== "markdown") return <div className="max-w-[800px] text-base leading-7 text-muted-foreground">
    {body && <p className="whitespace-pre-line wrap-anywhere">{body}</p>}
    {diagrams.map((diagram, index) => <TechnicalDiagram key={index} diagram={diagram} />)}
  </div>;

  return <div className="grid min-w-0 gap-x-8 lg:grid-cols-[minmax(0,800px)_200px] xl:gap-x-10 xl:grid-cols-[minmax(0,800px)_224px]">
    <Markdown remarkPlugins={[remarkGfm, [remarkProjectArticle, { diagrams }]]} skipHtml components={{
      ...components,
      figure: ({ node }) => {
        const diagram = diagrams[Number(node?.properties["data-diagram"])];
        return diagram ? <TechnicalDiagram diagram={diagram} /> : null;
      },
    }}>{body}</Markdown>
  </div>;
}
