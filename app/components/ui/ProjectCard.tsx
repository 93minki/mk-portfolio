import { Link } from "react-router";
import type { MainProject } from "~/lib/portfolio/main";
import { parseTechStack, parseImageUrls } from "~/lib/portfolio/parsers";
import { formatProjectPeriod, getProjectCategoryLabel, getProjectLinks, getProjectStatusLabel } from "~/lib/portfolio/project";

export function ProjectMeta({ project }: { project: MainProject }) {
  const positive = ["deployed", "field_used", "store_published", "internal_use"].includes(project.deployment_status ?? "");
  return <p className="text-[13px] leading-relaxed text-secondary-foreground">{getProjectCategoryLabel(project.category)} <span aria-hidden="true">·</span> <span className={positive ? "text-status-positive-foreground" : "text-status-neutral-foreground"}>{getProjectStatusLabel(project)}</span></p>;
}

export function ProjectListItem({ project }: { project: MainProject }) {
  return (
    <article className="flex min-w-0 items-center gap-4 px-5 py-5 transition-colors hover:bg-surface-hover md:px-6">
      <div className="min-w-0 flex-1">
        <h4 className="text-base leading-relaxed font-semibold md:text-lg"><Link to={`/projects/${project.id}`} className="rounded-sm underline-offset-4 hover:text-accent hover:underline">{project.title}</Link></h4>
        {project.description && <p className="mt-1 line-clamp-1 text-sm leading-relaxed text-muted-foreground">{project.description}</p>}
        <div className="mt-2"><ProjectMeta project={project} /></div>
      </div>
      <Link to={`/projects/${project.id}`} aria-label={`${project.title} 자세히 보기`} className="flex size-11 shrink-0 items-center justify-center rounded-lg text-accent hover:bg-surface-subtle"><span aria-hidden="true">→</span></Link>
    </article>
  );
}

export default function ProjectCard({ project }: { project: MainProject }) {
  const coverImage = parseImageUrls(project.image_url)[0];
  const techStack = [...new Set(parseTechStack(project.tech_stack))];
  const period = formatProjectPeriod(project);
  const links = getProjectLinks(project);

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-accent/50 md:p-6">
      {coverImage && <div className="mb-5 aspect-video overflow-hidden rounded-lg bg-surface-subtle"><img src={coverImage} alt={`${project.title} 화면`} width="640" height="360" loading="lazy" className="size-full object-contain" onError={event => { event.currentTarget.style.display = "none"; }} /></div>}
      <ProjectMeta project={project} />
      <h4 className="mt-3 text-xl leading-snug font-bold"><Link to={`/projects/${project.id}`} className="rounded-sm underline-offset-4 hover:text-accent hover:underline">{project.title}</Link></h4>
      {project.subtitle && <p className="mt-2 text-sm leading-relaxed font-medium text-muted-foreground">{project.subtitle}</p>}
      {project.description && <p className="mt-4 line-clamp-4 text-[15px] leading-7 text-muted-foreground">{project.description}</p>}
      <div className="mt-auto pt-5">
        {techStack.length > 0 && <ul aria-label="주요 사용 기술" className="mb-4 flex flex-wrap gap-2">
          {techStack.slice(0, 4).map(tech => <li key={tech} className="tech-tag">{tech}</li>)}
          {techStack.length > 4 && <li className="tech-tag" aria-label={`추가 기술 ${techStack.length - 4}개`}>+{techStack.length - 4}</li>}
        </ul>}
        {period && <p className="mb-3 text-[13px] text-secondary-foreground"><span className="sr-only">개발 기간: </span>{period}</p>}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border pt-3">
          <Link to={`/projects/${project.id}`} aria-label={`${project.title} 자세히 보기`} className="text-link">자세히 보기 <span aria-hidden="true">→</span></Link>
          {[links.demo, links.github].map(link => link && <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${project.title} ${link.label} (새 탭)`} className="text-link">{link.label} <span aria-hidden="true">↗</span></a>)}
        </div>
      </div>
    </article>
  );
}
