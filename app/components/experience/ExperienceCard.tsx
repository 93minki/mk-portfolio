import { Link } from "react-router";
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
      {experience.achievements.length > 0 && (
        <dl className="mt-6 grid gap-4 md:grid-cols-2">
          {experience.achievements.map((achievement, index) => (
            <div key={index} className="rounded-xl bg-surface-subtle p-5 md:p-6">
              <dt className="text-sm font-medium text-muted-foreground">{achievement.label}</dt>
              <dd className="mt-2">
                <span className="block text-2xl leading-snug font-bold text-accent lg:text-[28px]">{achievement.value}</span>
                <span className="mt-2 block text-[13px] leading-relaxed text-secondary-foreground">{achievement.evidence}</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {experience.workGroups.length > 0 ? (
        <div className="mt-8 space-y-6">
          {experience.workGroups.map((group, index) => (
            <div key={index}>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h4 className="text-base leading-relaxed font-semibold md:text-lg">
                  {group.projectId !== undefined ? <Link to={`/projects/${group.projectId}`} className="rounded-sm text-accent underline-offset-4 hover:underline">{group.title}<span className="sr-only"> 프로젝트 자세히 보기</span></Link> : group.title}
                </h4>
                {group.links.map(link => <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${group.title} ${link.label} (새 탭)`} className="text-link text-sm">{link.label}</a>)}
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] leading-7 text-muted-foreground marker:text-secondary-foreground md:text-base">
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
