import { useEffect, useRef, useState } from "react";
import ThemeToggle from "~/components/ui/ThemeToggle";

const navigation = [
  ["top", "홈"], ["experience", "경력"], ["skills", "기술"],
  ["projects", "프로젝트"], ["blog", "블로그"],
];

export default function SiteHeader({ ownerName }: { ownerName?: string }) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-10 focus:rounded-lg focus:bg-primary focus:p-3 focus:text-primary-foreground">본문으로 건너뛰기</a>
      <div className="page-container flex min-h-18 items-center justify-between gap-4 py-2">
        <a href="/#top" className="inline-flex min-h-11 min-w-0 items-center rounded-sm text-lg font-bold wrap-anywhere">{ownerName || "포트폴리오"}</a>
        <div className="flex shrink-0 items-center gap-3 md:gap-6">
          <nav aria-label="주요 메뉴" className="hidden md:block">
            <ul className="flex gap-1 lg:gap-3">
              {navigation.map(([id, label]) => <li key={id}><a href={`/#${id}`} className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground">{label}</a></li>)}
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
          {navigation.map(([id, label]) => <li key={id}><a href={`/#${id}`} onClick={() => { setOpen(false); menuButton.current?.focus(); }} className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-surface-hover">{label}</a></li>)}
        </ul>
      </nav>
    </header>
  );
}
