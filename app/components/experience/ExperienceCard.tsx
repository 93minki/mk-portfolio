import MetricTiles from "~/components/ui/MetricTiles";
import { Link } from "react-router";
import ExternalIcon from "~/components/ui/ExternalIcon";
import ExperienceDescription from "~/components/experience/ExperienceDescription";
import type { MainExperience } from "~/lib/portfolio/main";

export default function ExperienceCard({ experience }: { experience: MainExperience }) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5 md:p-8">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:gap-6">
        <div className="min-w-0">
          <h3 className="text-[22px] leading-snug font-bold md:text-2xl">{experience.company}</h3>
          <p className="mt-1 font-medium text-muted-foreground">{experience.position}</p>
        </div>
        <div className="shrink-0 text-sm leading-relaxed text-secondary-foreground md:text-right">
          {experience.period && <p>{experience.period}</p>}
          {experience.isCurrent && <span className="mt-2 inline-block rounded-md bg-status-positive px-2 py-1 text-xs font-medium text-status-positive-foreground">재직 중</span>}
          {experience.location && <p className="mt-2">{experience.location}</p>}
        </div>
      </div>
      {experience.summary && <p className="mt-5 whitespace-pre-wrap text-base leading-relaxed text-muted-foreground">{experience.summary}</p>}
      <MetricTiles achievements={experience.achievements} />
      {experience.workGroups.length > 0 ? (
        <div className="mt-8 grid gap-x-10 gap-y-8 lg:grid-cols-2">
          {experience.workGroups.map((group, index) => (
            <div key={index} className="border-t border-border pt-5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h4 className="text-balance text-base leading-relaxed font-semibold text-foreground md:text-lg">{group.title}</h4>
                {group.projectId !== undefined && <Link to={`/projects/${group.projectId}`} className="text-link">{group.projectTitle} 사례 보기</Link>}
                {group.links.map(link => <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${group.title} ${link.label} (새 탭)`} className="text-link gap-1 text-sm">{link.label}<ExternalIcon /></a>)}
              </div>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] leading-7 text-muted-foreground marker:text-secondary-foreground md:text-base">
                {group.items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      ) : experience.description && <ExperienceDescription text={experience.description} className="mt-6 text-muted-foreground" />}
      {experience.techTags.length > 0 && <ul aria-label="사용 기술" className="mt-8 flex flex-wrap gap-2 border-t border-border pt-5">{experience.techTags.map(tech => <li key={tech} className="tech-tag">{tech}</li>)}</ul>}
    </article>
  );
}
