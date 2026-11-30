import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { diagramSectionIndex, extractTocHeadings, safeMarkdownUrl, slugifyHeading, splitMarkdownSections, type MarkdownNode } from "./markdown.ts";

// Exercise the same parser as the UI without importing a second Markdown parser.
function parse(source: string): MarkdownNode {
  let tree: MarkdownNode = { type: "root", children: [] };
  renderToStaticMarkup(createElement(Markdown, {
    remarkPlugins: [remarkGfm, () => (parsed: MarkdownNode) => { tree = parsed; }],
  }, source));
  return tree;
}

test("heading slugs retain Korean, normalize Unicode and provide a safe empty fallback", () => {
  assert.equal(slugifyHeading("  기술적 의사결정 / React & UI! "), "기술적-의사결정-react-ui");
  assert.equal(slugifyHeading("한글".normalize("NFD")), "한글");
  assert.equal(slugifyHeading("!!! 🚀"), "section");
  assert.equal(slugifyHeading("__proto__"), "proto");
});

test("TOC uses visible inline text, maps H1 to H2, and ignores code and lower headings", () => {
  const tree = parse('# 개요\n\n## **기술** [선택](/docs) `API` ![구조](/image.png)\n\n### 하위\n\n```md\n## 코드 속 제목\n```\n\n    ## 들여쓴 코드\n\n> ## 인용 제목');
  assert.deepEqual(extractTocHeadings(tree).map(item => item.text), ["개요", "기술 선택 API 구조", "인용 제목"]);
});

test("duplicate and suffix-like headings get unique deterministic fragment IDs", () => {
  const tree = parse("## 개요\n## 개요\n## 개요-2\n## 개요\n## !!!\n## ???");
  const ids = extractTocHeadings(tree).map(item => item.id);
  assert.deepEqual(ids, ["section-개요", "section-개요-2", "section-개요-2-2", "section-개요-3", "section-section", "section-section-2"]);
  assert.deepEqual(extractTocHeadings(tree).map(item => item.id), ids);
});

test("section splitting preserves preamble, setext headings, GFM and cross-section definitions", () => {
  const tree = parse("소개\n\n첫 섹션\n---\n\n[참조][ref]\n\n### 하위\n\n~~~md\n## 가짜 제목\n~~~\n\n## 다음 섹션\n\n| 열 | 값 |\n| --- | --- |\n| A | B |\n\n[ref]: https://example.com");
  const before = structuredClone(tree);
  const sections = splitMarkdownSections(tree);
  assert.equal(sections.length, 3);
  assert.deepEqual(sections.map(section => section.heading?.text), [undefined, "첫 섹션", "다음 섹션"]);
  assert.deepEqual(sections[1].children.map(node => node.type), ["heading", "paragraph", "heading", "code"]);
  assert.deepEqual(sections[2].children.map(node => node.type), ["heading", "table", "definition"]);
  assert.deepEqual(sections.flatMap(section => section.children), tree.children);
  assert.deepEqual(tree, before, "pure helpers must not mutate the parsed tree");
});

test("nested rendered H2 headings do not desynchronize following section IDs", () => {
  const tree = parse("## 개요\n\n> ## 개요\n\n## 개요\n\n본문");
  assert.deepEqual(splitMarkdownSections(tree).map(section => section.heading?.id), ["section-개요", "section-개요-3"]);
});

test("diagrams attach to their section, or the first titled section when unmatched", () => {
  const sections = splitMarkdownSections(parse("소개\n\n## 개요\n\n본문\n\n## 구현\n\n내용"));
  assert.equal(diagramSectionIndex(sections, "구현"), 2);
  assert.equal(diagramSectionIndex(sections, "없는 제목"), 1);
  assert.equal(diagramSectionIndex(sections), 1);
  assert.equal(diagramSectionIndex(splitMarkdownSections(parse("제목 없는 본문"))), 0);
  assert.deepEqual(splitMarkdownSections(parse("")), []);
  assert.deepEqual(extractTocHeadings(parse("본문만")), []);
});

test("additional Markdown URL policy only permits web, email and relative destinations", () => {
  for (const value of ["https://example.com", "http://example.com", "mailto:hello@example.com", "/projects/7", "../docs", "#개요", "//example.com/image"]) {
    assert.equal(safeMarkdownUrl(value), value);
  }
  for (const value of ["javascript:alert(1)", "data:text/html,hi", "vbscript:x", "ftp://example.com", "tel:123", "java\nscript:x", "\\example.com", ""]) {
    assert.equal(safeMarkdownUrl(value), undefined);
  }
});
