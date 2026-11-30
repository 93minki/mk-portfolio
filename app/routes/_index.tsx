import { db } from "~/lib/db.server";
import { getProfileImageVersion } from "~/lib/profile-image.server";
import type { MetaFunction } from "react-router";
import { useLoaderData } from "react-router";
import ExperienceCard from "~/components/experience/ExperienceCard";
import SkillGroups from "~/components/skills/SkillGroups";
import ProjectCard, { ProjectListItem } from "~/components/ui/ProjectCard";
import SiteHeader from "~/components/ui/SiteHeader";
import SectionHeading from "~/components/ui/SectionHeading";
import type { Experience } from "~/types/experience";
import type { Skill, SkillGroup } from "~/types/skill";
import type { PortfolioSectionTexts } from "~/types/personal_info";
import { getVelogUsername, prepareExperience, prepareSkillSections } from "~/lib/portfolio/main";
import type { MainProject } from "~/lib/portfolio/main";
import { parseHeroKeywords } from "~/lib/portfolio/parsers";
import { getDisplayGroupLabel, safeHttpUrl } from "~/lib/portfolio/project";
import { fetchVelogPosts } from "~/utils/rss";

type PersonalInfoData = PortfolioSectionTexts & {
  name?: string;
  hero_title?: string;
  title?: string;
  bio?: string;
  email?: string;
  location?: string;
  github?: string;
  velog?: string;
};

export const meta: MetaFunction<typeof loader> = ({ loaderData }) => {
  const info = loaderData?.personalInfo;
  const title = [info?.name, info?.title].filter(Boolean).join(" - ") || "개발자 포트폴리오";
  const description = info?.bio || "경력과 기술, 프로젝트를 소개합니다.";
  return [
    { title },
    { name: "description", content: description },
    { name: "robots", content: "index, follow" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: info?.name ? `${info.name} 포트폴리오` : "포트폴리오" },
    ...(info?.name ? [{ name: "author", content: info.name }] : []),
  ];
};

export const loader = async () => {
  const rows = db.prepare("SELECT key, value FROM personal_info").all() as Array<{ key: string; value: string }>;
  const personalInfo: PersonalInfoData = Object.fromEntries(rows.map(row => [row.key, row.value]));
  const username = getVelogUsername(personalInfo.velog);
  const postsPromise = username ? fetchVelogPosts(username, 3) : Promise.resolve([]);
  // Only fields needed by MAIN are serialized; project bodies and admin metadata stay on the server.
  const projects = db.prepare(`
    SELECT id, content_key, title, subtitle, description, image_url, tech_stack,
      category, status, status_label, development_status, deployment_status,
      display_group, started_at, ended_at, period_label, github_url, demo_url, demo_label
    FROM projects WHERE display_group != 'hidden'
    ORDER BY CASE display_group WHEN 'professional' THEN 0 WHEN 'personal' THEN 1 ELSE 2 END,
      order_index ASC, id ASC
  `).all() as MainProject[];
  const experiences = db.prepare("SELECT * FROM experiences ORDER BY order_index ASC, id ASC").all() as Experience[];
  const groups = db.prepare("SELECT * FROM skill_groups ORDER BY order_index ASC, id ASC").all() as SkillGroup[];
  const skills = db.prepare("SELECT * FROM skills ORDER BY order_index ASC, name ASC").all() as Skill[];

  return {
    personalInfo,
    projects,
    experiences: experiences.map(experience => prepareExperience(experience, projects)),
    skillSections: prepareSkillSections(groups, skills),
    heroKeywords: [...new Set(parseHeroKeywords(personalInfo.hero_keywords))],
    velogPosts: await postsPromise,
    profileImageVersion: getProfileImageVersion(),
  };
};

function HeroTitle({ title, name }: { title: string; name?: string }) {
  if (title.includes("\n")) {
    return title.split("\n").map((line, index) => (
      <span key={index} className={index === 1 ? "text-accent" : undefined}>{index > 0 && <br />}{line}</span>
    ));
  }
  const nameIndex = name ? title.indexOf(name) : -1;
  if (name && nameIndex >= 0) {
    return <>{title.slice(0, nameIndex)}<span className="text-accent">{name}</span>{title.slice(nameIndex + name.length)}</>;
  }
  return title;
}

function ContactLinks({ info, primary = false }: { info: PersonalInfoData; primary?: boolean }) {
  const links = [
    ...(info.email?.trim() ? [{ label: "이메일", href: `mailto:${info.email.trim()}`, external: false }] : []),
    ...[{ label: "GitHub", href: safeHttpUrl(info.github) }, { label: "Velog", href: safeHttpUrl(info.velog) }]
      .flatMap(link => link.href ? [{ ...link, href: link.href, external: true }] : []),
  ];
  return links.map((link, index) => (
    <a key={link.label} href={link.href} target={link.external ? "_blank" : undefined} rel={link.external ? "noopener noreferrer" : undefined}
      className={primary ? index === 0 ? "inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90" : "contact-button" : "text-link"}
      aria-label={link.external ? `${link.label} (새 탭)` : undefined}>
      {link.label}{link.external && <span className="ml-2" aria-hidden="true">↗</span>}
    </a>
  ));
}

export default function Index() {
  const { personalInfo, projects, experiences, skillSections, heroKeywords, velogPosts, profileImageVersion } = useLoaderData<typeof loader>();
  const heroTitle = personalInfo.hero_title || (personalInfo.name ? `안녕하세요, ${personalInfo.name}입니다` : "포트폴리오");
  const projectGroups = (["professional", "personal", "research_other"] as const).map(group => ({
    group,
    projects: projects.filter(project => group === "research_other"
      ? project.display_group !== "professional" && project.display_group !== "personal"
      : project.display_group === group),
  })).filter(group => group.projects.length);

  return (
    <>
      <SiteHeader ownerName={personalInfo.name} />
      <main id="main" tabIndex={-1} className="portfolio-main page-container pb-16 md:pb-24">
        <section id="top" aria-label="소개" className="py-12 text-center md:py-16 lg:py-20">
          {profileImageVersion ? (
            <img src={`/profile-image?v=${profileImageVersion}`} alt={personalInfo.name ? `${personalInfo.name} 프로필` : "프로필"} width="96" height="96" className="mx-auto mb-5 size-24 rounded-full object-contain" onError={event => { event.currentTarget.style.display = "none"; }} />
          ) : personalInfo.name && (
            <div aria-hidden="true" className="mx-auto mb-5 flex size-24 items-center justify-center rounded-full bg-surface-subtle text-3xl font-bold text-accent">{personalInfo.name.charAt(0)}</div>
          )}
          {personalInfo.title && <p className="mb-4 text-sm font-medium text-muted-foreground md:text-base">{personalInfo.title}</p>}
          <h1 className="mx-auto max-w-4xl text-[34px] leading-[1.25] font-bold tracking-tight md:text-5xl lg:text-[56px]"><HeroTitle title={heroTitle} name={personalInfo.name} /></h1>
          {personalInfo.bio && <p className="mx-auto mt-6 max-w-[700px] whitespace-pre-wrap text-base leading-7 text-muted-foreground">{personalInfo.bio}</p>}
          {heroKeywords.length > 0 && <ul aria-label="핵심 키워드" className="mt-5 flex flex-wrap justify-center gap-2">{heroKeywords.map(keyword => <li key={keyword} className="rounded-md bg-surface-subtle px-3 py-1.5 text-sm text-muted-foreground">{keyword}</li>)}</ul>}
          {personalInfo.location && <p className="mt-5 text-sm text-secondary-foreground">{personalInfo.location}</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-3"><ContactLinks info={personalInfo} primary /></div>
        </section>

        <div className="space-y-16 md:space-y-20 lg:space-y-24">
          <section id="experience" aria-labelledby="experience-heading">
            <SectionHeading id="experience-heading" title={personalInfo.section_experience_title || "실무 경력"} subtitle={personalInfo.section_experience_subtitle} />
            {experiences.length ? <div className="space-y-6">{experiences.map(experience => <ExperienceCard key={experience.id} experience={experience} />)}</div> : <p className="text-muted-foreground">등록된 경력이 없습니다.</p>}
          </section>

          <section id="skills" aria-labelledby="skills-heading">
            <SectionHeading id="skills-heading" title={personalInfo.section_skills_title || "기술 역량"} subtitle={personalInfo.section_skills_subtitle} />
            {skillSections.length ? <SkillGroups sections={skillSections} /> : <p className="text-muted-foreground">등록된 기술이 없습니다.</p>}
          </section>

          <section id="projects" aria-labelledby="projects-heading">
            <SectionHeading id="projects-heading" title={personalInfo.section_projects_title || "주요 프로젝트"} subtitle={personalInfo.section_projects_subtitle} />
            {projectGroups.length ? <div className="space-y-10">
              {projectGroups.map(({ group, projects: items }) => (
                <div key={group}>
                  <h3 className="mb-5 text-lg font-semibold md:text-xl">{getDisplayGroupLabel(group)}</h3>
                  {group === "research_other" ? <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">{items.map(project => <ProjectListItem key={project.id} project={project} />)}</div> : <div className={`grid gap-5 md:grid-cols-2 ${group === "personal" ? "lg:grid-cols-3" : ""}`}>{items.map(project => <ProjectCard key={project.id} project={project} />)}</div>}
                </div>
              ))}
            </div> : <p className="text-muted-foreground">등록된 프로젝트가 없습니다.</p>}
          </section>

          <section id="blog" aria-labelledby="blog-heading">
            <SectionHeading id="blog-heading" title="블로그" subtitle="최근 작성한 글입니다." />
            {velogPosts.length ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {velogPosts.map((post, index) => {
                const href = safeHttpUrl(post.link);
                const date = new Date(post.pubDate);
                return (
                  <article key={index} className="flex min-w-0 flex-col rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent/50 md:p-6">
                    <h3 className="text-lg leading-relaxed font-semibold">{href ? <a href={href} target="_blank" rel="noopener noreferrer" className="rounded-sm underline-offset-4 hover:text-accent hover:underline">{post.title}</a> : post.title}</h3>
                    <p className="mt-3 line-clamp-3 text-sm leading-7 text-muted-foreground">{post.description}</p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 pt-5">
                      {!Number.isNaN(date.getTime()) && <time dateTime={date.toISOString()} className="text-[13px] text-secondary-foreground">{date.toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Seoul" })}</time>}
                      {href && <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${post.title} 읽어보기 (새 탭)`} className="text-link">읽어보기 <span aria-hidden="true">↗</span></a>}
                    </div>
                  </article>
                );
              })}
            </div> : <div className="rounded-xl border border-border bg-surface p-6 text-muted-foreground">
              <p>지금은 표시할 블로그 글이 없습니다.</p>
              {safeHttpUrl(personalInfo.velog) && <a href={personalInfo.velog} target="_blank" rel="noopener noreferrer" className="text-link mt-2">Velog에서 글 보기 <span aria-hidden="true">↗</span></a>}
            </div>}
          </section>
        </div>
      </main>
      <footer className="border-t border-border">
        <div className="page-container flex flex-col items-start justify-between gap-3 py-8 sm:flex-row sm:items-center">
          <p className="text-sm text-secondary-foreground">{personalInfo.name ? `${personalInfo.name} · 포트폴리오` : "포트폴리오"}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2"><ContactLinks info={personalInfo} /></div>
        </div>
      </footer>
    </>
  );
}
