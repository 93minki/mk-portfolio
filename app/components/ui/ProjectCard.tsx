import { useEffect, useRef, useState } from "react";
import ExternalIcon from "~/components/ui/ExternalIcon";
import { Link } from "react-router";
import type { MainProject } from "~/lib/portfolio/main";
import { parseTechStack, parseImages } from "~/lib/portfolio/parsers";
import { formatProjectPeriod, getProjectCategoryLabel, getProjectLinks, getProjectStatusLabel } from "~/lib/portfolio/project";

export function ProjectMeta({ project }: { project: MainProject }) {
  const positive = ["deployed", "field_used", "store_published", "internal_use"].includes(project.deployment_status ?? "");
  return <p className="text-[13px] leading-relaxed text-secondary-foreground">{getProjectCategoryLabel(project.category)} <span aria-hidden="true">·</span> <span className={positive ? "text-status-positive-foreground" : "text-status-neutral-foreground"}>{getProjectStatusLabel(project)}</span></p>;
}

export function ProjectListItem({ project }: { project: MainProject }) {
  return (
    <article className="relative flex min-w-0 items-center gap-4 px-5 py-5 transition-colors hover:bg-surface-hover md:px-6">
      <div className="min-w-0 flex-1">
        <ProjectMeta project={project} />
        <h4 className="mt-2 text-base leading-relaxed font-semibold md:text-lg"><Link to={`/projects/${project.id}`} state={{ fromProjects: 1 }} className="rounded-sm underline-offset-4 hover:text-accent hover:underline after:absolute after:inset-0 after:content-['']">{project.title}</Link></h4>
        {project.description && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{project.description}</p>}
      </div>
      <Link to={`/projects/${project.id}`} state={{ fromProjects: 1 }} tabIndex={-1} aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-lg text-accent hover:bg-surface-subtle"><svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 12h16m-6-6 6 6-6 6" /></svg></Link>
    </article>
  );
}

export default function ProjectCard({ project, featured = false }: { project: MainProject; featured?: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const cover = parseImages(project.image_url)[0];
  const coverImage = cover?.src;
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth === 0) setImageFailed(true);
  }, [coverImage]);
  const techStack = [...new Set(parseTechStack(project.tech_stack))];
  const period = formatProjectPeriod(project);
  const links = getProjectLinks(project);

  return (
    <article className={`relative flex min-w-0 flex-col rounded-2xl border border-border bg-surface transition-colors hover:border-accent/50 ${featured ? "p-6 md:p-8" : "p-5 md:p-6"}`}>
      {coverImage && !imageFailed && <div className="mb-5 aspect-video overflow-hidden rounded-lg border border-border bg-surface-subtle"><img ref={imageRef} src={coverImage} alt={cover?.alt || `${project.title} 화면`} width="640" height="360" loading="lazy" className="size-full object-cover object-top" onError={() => setImageFailed(true)} /></div>}
      <ProjectMeta project={project} />
      <h4 className={`mt-3 leading-snug font-bold ${featured ? "text-2xl" : "text-xl"}`}><Link to={`/projects/${project.id}`} state={{ fromProjects: 1 }} className="rounded-sm underline-offset-4 hover:text-accent hover:underline after:absolute after:inset-0 after:content-['']">{project.title}</Link></h4>
      {project.subtitle && <p className="mt-2 text-sm leading-relaxed font-medium text-muted-foreground">{project.subtitle}</p>}
      {project.description && <p className="mt-4 text-[15px] leading-7 text-muted-foreground">{project.description}</p>}
      {featured && (project.role || period) && <dl className="mt-5 grid gap-4 border-y border-border py-4 sm:grid-cols-2">
        {project.role && <div><dt className="text-[13px] text-secondary-foreground">역할</dt><dd className="mt-1 text-sm font-medium text-foreground">{project.role}</dd></div>}
        {period && <div><dt className="text-[13px] text-secondary-foreground">기간</dt><dd className="mt-1 text-sm font-medium text-foreground">{period}</dd></div>}
      </dl>}
      <div className="mt-auto pt-5">
        {techStack.length > 0 && <ul aria-label="주요 사용 기술" className="mb-4 flex flex-wrap gap-2">
          {techStack.map(tech => <li key={tech} className="tech-tag">{tech}</li>)}
        </ul>}
        {!featured && period && <p className="mb-3 text-[13px] text-secondary-foreground"><span className="sr-only">개발 기간: </span>{period}</p>}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border pt-3">
          <Link to={`/projects/${project.id}`} state={{ fromProjects: 1 }} tabIndex={-1} aria-hidden="true" className="text-link">자세히 보기</Link>
          {[links.demo, links.github].map(link => link && <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${project.title} ${link.label} (새 탭)`} className="text-link relative z-10 gap-1">{link.label}<ExternalIcon /></a>)}
        </div>
      </div>
    </article>
  );
}
