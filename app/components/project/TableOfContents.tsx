import { useEffect, useRef, useState } from "react";
import type { TocHeading } from "~/lib/portfolio/markdown";

export default function TableOfContents({ headings }: { headings: TocHeading[] }) {
  const [active, setActive] = useState<string | undefined>(headings[0]?.id);
  const clicked = useRef<string | undefined>(undefined);
  useEffect(() => {
    const elements = headings.map(heading => document.getElementById(heading.id)).filter((element): element is HTMLElement => Boolean(element));
    const updateActive = () => {
      const visible = (element: HTMLElement) => {
        const top = element.getBoundingClientRect().top;
        return top >= 0 && top < window.innerHeight;
      };
      const selected = elements.find(element => element.id === clicked.current);
      if (selected && visible(selected)) {
        setActive(selected.id);
        return;
      }
      clicked.current = undefined;
      const passed = elements.filter(element => element.getBoundingClientRect().top <= 160);
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setActive((atEnd ? elements.find(visible) : undefined)?.id ?? (passed.at(-1) ?? elements[0])?.id);
    };
    const observer = window.IntersectionObserver ? new IntersectionObserver(updateActive, { rootMargin: "-96px 0px -60% 0px", threshold: 0 }) : null;
    elements.forEach(element => {
      observer?.observe(element);
      const section = element.closest("section");
      if (section) observer?.observe(section);
    });
    window.addEventListener("scroll", updateActive, { passive: true });
    updateActive();
    return () => { observer?.disconnect(); window.removeEventListener("scroll", updateActive); };
  }, [headings]);

  const links = <ol className="space-y-1">
    {headings.map(heading => <li key={heading.id}>
      <a href={`#${heading.id}`} onClick={() => { clicked.current = heading.id; setActive(heading.id); }} aria-current={active === heading.id ? "location" : undefined}
        className={`flex min-h-11 items-center rounded-lg px-3 py-2 text-sm leading-relaxed transition-colors hover:bg-surface-hover ${active === heading.id ? "bg-surface-subtle font-semibold text-accent" : "text-muted-foreground"}`}>{heading.text || "제목 없는 섹션"}</a>
    </li>)}
  </ol>;

  return <aside className="project-toc min-w-0">
    <details className="mb-8 rounded-xl border border-border bg-surface p-3 lg:hidden">
      <summary className="min-h-11 cursor-pointer px-3 py-2 font-semibold">목차</summary>
      <nav aria-label="본문 목차">{links}</nav>
    </details>
    <nav aria-label="본문 목차" className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto px-1 lg:block">
      <p className="mb-3 px-3 text-sm font-semibold">목차</p>{links}
    </nav>
  </aside>;
}
