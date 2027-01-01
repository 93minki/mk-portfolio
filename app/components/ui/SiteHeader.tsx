import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import ThemeToggle from "~/components/ui/ThemeToggle";

const navigation = [
  ["top", "홈"], ["experience", "경력"], ["skills", "기술"],
  ["projects", "프로젝트"], ["blog", "블로그"],
];

export default function SiteHeader({ ownerName }: { ownerName?: string }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const { pathname } = useLocation();
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (pathname !== "/") return;
    const sections = navigation.map(([id]) => document.getElementById(id)).filter((element): element is HTMLElement => element !== null);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActive(entry.target.id);
        else setActive(current => current === entry.target.id ? null : current);
      }
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    const closeOnOutside = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    const media = matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => { if (media.matches) setOpen(false); };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutside);
    media.addEventListener("change", closeOnDesktop);
    closeOnDesktop();
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutside);
      media.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);

  return (
    <header ref={header} className="sticky top-0 z-50 border-b border-border bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-10 focus:rounded-lg focus:bg-primary focus:p-3 focus:text-primary-foreground">본문으로 건너뛰기</a>
      <div className="page-container flex min-h-18 items-center justify-between gap-4 py-2">
        <a href="/#top" className="inline-flex min-h-11 min-w-0 items-center rounded-sm text-lg font-bold wrap-anywhere">{ownerName || "포트폴리오"}</a>
        <div className="flex shrink-0 items-center gap-3 md:gap-6">
          <nav aria-label="주요 메뉴" className="hidden md:block">
            <ul className="flex gap-1 lg:gap-3">
              {navigation.map(([id, label]) => <li key={id}><a href={`/#${id}`} aria-current={pathname.startsWith("/projects/") && id === "projects" ? "page" : pathname === "/" && active === id ? "location" : undefined} className={`inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors hover:bg-surface-hover hover:text-foreground ${(pathname === "/" && active === id) || (pathname.startsWith("/projects/") && id === "projects") ? "text-foreground underline underline-offset-4" : "text-muted-foreground"}`}>{label}</a></li>)}
            </ul>
          </nav>
          <ThemeToggle />
          <button ref={menuButton} type="button" aria-expanded={open} aria-controls="mobile-navigation" aria-label={open ? "메뉴 닫기" : "메뉴 열기"} onClick={() => setOpen(!open)} className="flex size-11 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-surface-hover md:hidden">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d={open ? "M6 6l12 12M6 18L18 6" : "M4 6h16M4 12h16M4 18h16"} /></svg>
          </button>
        </div>
      </div>
      <nav id="mobile-navigation" aria-label="모바일 주요 메뉴" hidden={!open} className="border-t border-border md:hidden">
        <ul className="page-container grid grid-cols-2 gap-1 py-3">
          {navigation.map(([id, label]) => <li key={id}><a href={`/#${id}`} onClick={() => { setOpen(false); if (pathname !== "/") { try { sessionStorage.setItem("mobile-navigation-focus", id); } catch { /* 저장할 수 없으면 기본 앵커 이동을 따른다. */ } } requestAnimationFrame(() => { const heading = document.querySelector<HTMLElement>(`#${id} h1, #${id} h2`); if (heading) { heading.tabIndex = -1; heading.focus(); } }); }} aria-current={pathname.startsWith("/projects/") && id === "projects" ? "page" : pathname === "/" && active === id ? "location" : undefined} className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-medium hover:bg-surface-hover ${(pathname === "/" && active === id) || (pathname.startsWith("/projects/") && id === "projects") ? "text-foreground underline underline-offset-4" : "text-muted-foreground"}`}>{label}</a></li>)}
        </ul>
      </nav>
    </header>
  );
}
