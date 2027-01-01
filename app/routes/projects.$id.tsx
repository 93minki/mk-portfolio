import type { Route } from "./+types/projects.$id";
import { db } from "~/lib/db.server";
import { isRouteErrorResponse, Link, useLocation, useNavigate } from "react-router";
import type { MouseEvent } from "react";
import SiteHeader from "~/components/ui/SiteHeader";
import ExternalIcon from "~/components/ui/ExternalIcon";
import ProjectArticle from "~/components/project/ProjectArticle";
import ProjectGallery from "~/components/project/ProjectGallery";
import { parseAchievements } from "~/lib/portfolio/parsers";
import { prepareProjectDetail, type DetailProjectRow } from "~/lib/portfolio/detail";
import "~/components/project/project.css";

export const loader = async ({ params }: Route.LoaderArgs) => {
  const { id } = params;
  if (!id || !/^\d+$/.test(id) || !Number.isSafeInteger(Number(id))) {
    throw new Response("프로젝트를 찾을 수 없습니다", { status: 404 });
  }

  const row = db.prepare(`
    SELECT content_key, title, subtitle, description, long_description, description_format,
      category, status, role, started_at, ended_at, period_label,
      development_status, deployment_status, status_label,
      github_url, demo_url, demo_label, image_url, tech_stack, dev_tools, diagrams
    FROM projects WHERE id = ? AND (display_group IS NULL OR display_group != 'hidden')
  `).get(Number(id)) as (DetailProjectRow & { content_key: string | null }) | undefined;
  if (!row) throw new Response("프로젝트를 찾을 수 없습니다", { status: 404 });

  const achievements = row.content_key ? (db.prepare("SELECT achievements FROM experiences").all() as { achievements: string | null }[]).flatMap(experience => parseAchievements(experience.achievements).filter(item => item.project_key === row.content_key).map(({ label, value, evidence }) => ({ label, value, evidence }))) : [];
  const owner = db.prepare("SELECT value FROM personal_info WHERE key = 'name'").get() as { value: string } | undefined;
  const projects = db.prepare(`
    SELECT id, title FROM projects WHERE display_group IS NULL OR display_group != 'hidden'
    ORDER BY CASE display_group WHEN 'professional' THEN 0 WHEN 'personal' THEN 1 ELSE 2 END, order_index, id
  `).all() as { id: number; title: string }[];
  const currentIndex = projects.findIndex(project => project.id === Number(id));
  return { project: prepareProjectDetail(row), achievements, ownerName: owner?.value || "포트폴리오", previous: projects[currentIndex - 1] ?? null, next: projects[currentIndex + 1] ?? null };

};

export const meta = ({ loaderData }: Route.MetaArgs) => {
  if (!loaderData) return [
    { title: "프로젝트를 찾을 수 없습니다" },
    { name: "description", content: "요청하신 프로젝트를 찾을 수 없습니다." },
    { name: "robots", content: "noindex" },
  ];
  const { project, ownerName } = loaderData;
  const title = `${project.title} - ${ownerName} 포트폴리오`;
  const description = project.description || `${ownerName}의 프로젝트 상세 정보`;
  return [
    { title }, { name: "description", content: description },
    { name: "keywords", content: [project.title, "프로젝트", "포트폴리오", ownerName, ...project.techStack].join(", ") },
    { name: "author", content: ownerName }, { name: "robots", content: "index, follow" },
    { property: "og:title", content: title }, { property: "og:description", content: description },
    { property: "og:type", content: "article" }, { property: "og:site_name", content: `${ownerName} Portfolio` },
  ];
};

export default function ProjectDetail({ loaderData }: Route.ComponentProps) {
  const { project, achievements, ownerName, previous, next } = loaderData;
  const location = useLocation();
  const navigate = useNavigate();
  const state: unknown = location.state;
  const fromProjects = state !== null && typeof state === "object" && "fromProjects" in state && typeof state.fromProjects === "number" ? state.fromProjects : undefined;
  const nextState = fromProjects === undefined ? undefined : { fromProjects: fromProjects + 1 };
  const goBack = (event: MouseEvent<HTMLAnchorElement>) => {
    if (fromProjects !== undefined && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); navigate(-fromProjects); }
  };
  const metadata = [["역할", project.role], ["개발 기간", project.period], ["상태", project.statusLabel]];
  const visibleMetadata = metadata.filter(([, value]) => value);
  const metadataColumns = visibleMetadata.length === 3 ? "sm:grid-cols-[2fr_1fr_1fr]" : visibleMetadata.length === 2 ? (project.role ? "sm:grid-cols-[2fr_1fr]" : "sm:grid-cols-2") : "";
  const extraHeadings = [
    ...(project.techStack.length ? [{ id: "tech-stack", text: "사용 기술" }] : []),
    ...(project.devTools.length ? [{ id: "dev-tools", text: "개발 도구" }] : []),
  ];
  return <div className="min-h-screen bg-background text-foreground">
    <SiteHeader ownerName={ownerName} />
    <main id="main" className="project-detail page-container py-8 md:py-12">
      <div className="project-frame">
      <Link to="/#projects" onClick={goBack} className="text-link mb-8">← 프로젝트 목록으로</Link>
      <article>
        <header className="mb-10 max-w-[800px] md:mb-12">
          <p className="mb-3 text-sm leading-relaxed text-secondary-foreground">
            {project.categoryLabel}{project.statusLabel && !visibleMetadata.some(([label]) => label === "상태") && <> <span aria-hidden="true">·</span> <span className={project.positiveStatus ? "text-status-positive-foreground" : "text-status-neutral-foreground"}>{project.statusLabel}</span></>}
          </p>
          <h1 className="text-[30px] leading-snug font-bold md:text-[40px]">{project.title}</h1>
          {project.subtitle && <p className="mt-3 text-lg leading-relaxed font-medium text-muted-foreground">{project.subtitle}</p>}
          {project.description && <p className="mt-5 text-base leading-7 whitespace-pre-line text-muted-foreground">{project.description}</p>}
          {visibleMetadata.length > 0 && <dl className={`mt-8 grid gap-6 border-y border-border py-6 ${metadataColumns}`}>
            {metadata.map(([label, value]) => value && <div key={label} className="min-w-0">
              <dt className="mb-2 text-[13px] text-secondary-foreground">{label}</dt>
              <dd className={`text-sm leading-6 font-medium ${label === "상태" ? (project.positiveStatus ? "text-status-positive-foreground" : "text-status-neutral-foreground") : ""}`}>{value}</dd>
            </div>)}
          </dl>}
          {project.links.length > 0 && <div className="mt-6 flex flex-wrap gap-3">
            {project.links.map(link => <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} (새 탭)`} className="contact-button gap-2">{link.label}<ExternalIcon /></a>)}
          </div>}
        </header>
        <div className="max-w-[800px]"><ProjectGallery key={JSON.stringify(project.images)} images={project.images} title={project.title} /></div>
        <ProjectArticle key={`${project.title}-${project.format}`} body={project.body} format={project.format} diagrams={project.diagrams} extraHeadings={extraHeadings} achievements={achievements} />
        <div className="mt-12 max-w-[800px] space-y-8 border-t border-border pt-8">
          {[["사용 기술", "tech-stack", project.techStack], ["개발 도구", "dev-tools", project.devTools]].map(([label, id, tags]) =>
            Array.isArray(tags) && tags.length > 0 && <section key={String(id)} aria-labelledby={String(id)}>
              <h2 id={String(id)} className="project-detail-section-title mb-4">{label}</h2>
              <ul className="flex flex-wrap gap-2">{tags.map((tag, index) => <li key={index} className="tech-tag">{tag}</li>)}</ul>
            </section>
          )}
        </div>
      </article>
      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link to="/#projects" onClick={goBack} className="text-link">← 프로젝트 목록으로</Link>
        {previous && <Link to={`/projects/${previous.id}`} state={nextState} className="text-link">이전 사례: {previous.title}</Link>}
        {next && <Link to={`/projects/${next.id}`} state={nextState} className="text-link">다음 사례: {next.title}</Link>}
      </div>
      </div>
    </main>
  </div>;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const detail = error instanceof Error ? error.stack || error.message : isRouteErrorResponse(error) ? `${error.status} ${error.statusText} ${String(error.data)}` : String(error);
  return <div className="min-h-screen bg-background text-foreground">
    <SiteHeader />
    <main id="main" className="page-container py-12">
      <h1 className="text-2xl font-bold">{notFound ? "프로젝트를 찾을 수 없습니다" : "문제가 생겼습니다"}</h1>
      {!notFound && <p className="mt-4">잠시 후 다시 시도해 주세요.</p>}
      <Link to="/#projects" className="text-link mt-6">← 프로젝트 목록으로</Link>
      {import.meta.env.DEV && <pre className="mt-6 overflow-auto whitespace-pre-wrap">{detail}</pre>}
    </main>
  </div>;
}
