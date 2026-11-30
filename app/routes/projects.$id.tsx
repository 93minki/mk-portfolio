import { db } from "~/lib/db.server";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Link, useLoaderData } from "react-router";
import SiteHeader from "~/components/ui/SiteHeader";
import ProjectArticle from "~/components/project/ProjectArticle";
import ProjectGallery from "~/components/project/ProjectGallery";
import { prepareProjectDetail, type DetailProjectRow } from "~/lib/portfolio/detail";
import "~/components/project/project.css";

export const loader = async ({ params }: LoaderFunctionArgs) => {
  const { id } = params;
  if (!id || !/^\d+$/.test(id) || !Number.isSafeInteger(Number(id))) {
    throw new Response("프로젝트를 찾을 수 없습니다", { status: 404 });
  }

  const row = db.prepare(`
    SELECT title, subtitle, description, long_description, description_format,
      category, status, role, started_at, ended_at, period_label,
      development_status, deployment_status, status_label,
      github_url, demo_url, demo_label, image_url, tech_stack, dev_tools, diagrams
    FROM projects WHERE id = ? AND (display_group IS NULL OR display_group != 'hidden')
  `).get(Number(id)) as DetailProjectRow | undefined;
  if (!row) throw new Response("프로젝트를 찾을 수 없습니다", { status: 404 });

  const owner = db.prepare("SELECT value FROM personal_info WHERE key = 'name'").get() as { value: string } | undefined;
  return { project: prepareProjectDetail(row), ownerName: owner?.value || "포트폴리오" };
};

export const meta: MetaFunction<typeof loader> = ({ loaderData }) => {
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

export default function ProjectDetail() {
  const { project, ownerName } = useLoaderData<typeof loader>();
  const metadata = [["역할", project.role], ["개발 기간", project.period], ["상태", project.statusLabel]];
  return <div className="min-h-screen bg-background text-foreground">
    <SiteHeader ownerName={ownerName} />
    <main id="main" className="project-detail mx-auto max-w-[1120px] px-4 py-8 md:px-6 md:py-12 lg:px-8">
      <Link to="/#projects" className="text-link mb-8">← 프로젝트 목록으로</Link>
      <article>
        <header className="mb-10 max-w-[800px] md:mb-12">
          <p className="mb-3 text-sm leading-relaxed text-secondary-foreground">
            {project.categoryLabel}{project.statusLabel && <> <span aria-hidden="true">·</span> <span className={project.positiveStatus ? "text-status-positive-foreground" : "text-status-neutral-foreground"}>{project.statusLabel}</span></>}
          </p>
          <h1 className="text-[30px] leading-snug font-bold md:text-[40px]">{project.title}</h1>
          {project.subtitle && <p className="mt-3 text-lg leading-relaxed font-medium text-muted-foreground">{project.subtitle}</p>}
          {project.description && <p className="mt-5 text-base leading-7 whitespace-pre-line text-muted-foreground">{project.description}</p>}
          {metadata.some(([, value]) => value) && <dl className="mt-8 grid gap-6 border-y border-border py-6 sm:grid-cols-[2fr_1fr_1fr]">
            {metadata.map(([label, value]) => value && <div key={label} className="min-w-0">
              <dt className="mb-2 text-[13px] text-secondary-foreground">{label}</dt>
              <dd className="text-sm leading-6 font-medium">{value}</dd>
            </div>)}
          </dl>}
          {project.links.length > 0 && <div className="mt-6 flex flex-wrap gap-3">
            {project.links.map(link => <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} (새 탭)`} className="contact-button">{link.label} <span aria-hidden="true">↗</span></a>)}
          </div>}
        </header>
        <div className="max-w-[800px]"><ProjectGallery key={JSON.stringify(project.images)} images={project.images} title={project.title} /></div>
        <ProjectArticle key={`${project.title}-${project.format}`} body={project.body} format={project.format} diagrams={project.diagrams} />
        <div className="mt-12 max-w-[800px] space-y-8 border-t border-border pt-8">
          {[["사용 기술", project.techStack], ["개발 도구", project.devTools]].map(([label, tags]) =>
            Array.isArray(tags) && tags.length > 0 && <section key={String(label)} aria-label={String(label)}>
              <h2 className="mb-4 text-xl font-bold">{label}</h2>
              <ul className="flex flex-wrap gap-2">{tags.map((tag, index) => <li key={index} className="tech-tag">{tag}</li>)}</ul>
            </section>
          )}
        </div>
      </article>
      <Link to="/#projects" className="text-link mt-10">← 목록으로</Link>
    </main>
  </div>;
}
