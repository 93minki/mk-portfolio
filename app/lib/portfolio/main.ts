import type { Experience } from "../../types/experience.ts";
import type { Project } from "../../types/project.ts";
import type { Skill, SkillGroup } from "../../types/skill.ts";
import { SKILL_CATEGORIES } from "../../utils/categories.ts";
import { parseAchievements, parseTechTags, parseWorkGroups } from "./parsers.ts";
import { formatProjectDate, safeHttpUrl } from "./project.ts";

export type MainProject = Pick<Project,
  "id" | "content_key" | "title" | "subtitle" | "description" | "image_url" |
  "tech_stack" | "category" | "status" | "status_label" | "development_status" |
  "deployment_status" | "display_group" | "started_at" | "ended_at" | "period_label" |
  "github_url" | "demo_url" | "demo_label" | "role"
>;

export function formatExperiencePeriod(experience: Pick<Experience, "start_date" | "end_date" | "is_current">): string | null {
  const start = formatProjectDate(experience.start_date)?.slice(0, 7);
  const end = experience.is_current ? "현재" : formatProjectDate(experience.end_date)?.slice(0, 7);
  return start && end ? `${start} — ${end}` : start || end || null;
}

export function prepareExperience(experience: Experience, projects: MainProject[]) {
  const visibleProjects = new Map(projects
    .filter(project => project.display_group && project.display_group !== "hidden" && project.content_key)
    .map(project => [project.content_key, { id: project.id, title: project.title }]));
  const workGroups = parseWorkGroups(experience.work_groups).map(group => ({
    title: group.title,
    items: group.items,
    projectId: group.project_key ? visibleProjects.get(group.project_key)?.id : undefined,
    projectTitle: group.project_key ? visibleProjects.get(group.project_key)?.title : undefined,
    links: [["블로그", group.blog_url], ["GitHub", group.github_url]].flatMap(([label, url]) => {
      const href = safeHttpUrl(url);
      return href ? [{ label: label as string, href }] : [];
    }),
  }));
  return {
    id: experience.id,
    company: experience.company_name,
    position: experience.position,
    period: formatExperiencePeriod(experience),
    isCurrent: Boolean(experience.is_current),
    location: experience.location,
    summary: experience.summary,
    description: workGroups.length ? null : experience.description,
    achievements: parseAchievements(experience.achievements),
    workGroups,
    techTags: [...new Set(parseTechTags(experience.tech_tags))],
  };
}

export type MainExperience = ReturnType<typeof prepareExperience>;

export function getCurrentRoleLine(experiences: MainExperience[]): string | null {
  const current = experiences.find(experience => experience.isCurrent);
  if (!current) return null;
  return [current.company, current.position, current.period]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map(value => value.trim()).join(" · ");
}
export type SkillChip = Pick<Skill, "id" | "name" | "icon_name">;
export interface MainSkillGroup {
  key: string;
  label: string;
  description?: string | null;
  skills: SkillChip[];
}
export interface SkillSection {
  key: string;
  label: string;
  groups: MainSkillGroup[];
}

export function prepareSkillSections(groups: SkillGroup[], skills: Skill[]): SkillSection[] {
  const orderedSkills = [...skills].sort((a, b) => a.order_index - b.order_index || a.name.localeCompare(b.name));
  const chips = (items: Skill[]): SkillChip[] => items.map(({ id, name, icon_name }) => ({ id, name, icon_name }));
  if (groups.length) {
    return (["core", "additional"] as const).map(tier => ({
      key: tier,
      label: tier === "core" ? "핵심 실무 역량" : "추가 경험",
      groups: groups.filter(group => group.tier === tier)
        .sort((a, b) => a.order_index - b.order_index || a.id - b.id)
        .map(group => ({
          key: group.group_key, label: group.label, description: group.description,
          skills: chips(orderedSkills.filter(skill => skill.group_id === group.id)),
        })),
    })).filter(section => section.groups.length);
  }
  const categories = [...new Set(orderedSkills.map(skill => skill.category))];
  const known = SKILL_CATEGORIES.map(category => category.value);
  categories.sort((a, b) => {
    const rank = (value: string) => known.includes(value) ? known.indexOf(value) : known.length;
    return rank(a) - rank(b) || a.localeCompare(b);
  });
  return categories.length ? [{
    key: "legacy", label: "사용 기술",
    groups: categories.map(category => ({
      key: category,
      label: SKILL_CATEGORIES.find(item => item.value === category)?.description ?? category,
      skills: chips(orderedSkills.filter(skill => skill.category === category)),
    })),
  }] : [];
}

export function getVelogUsername(value: unknown): string | null {
  const safe = safeHttpUrl(value);
  if (!safe) return null;
  const url = new URL(safe);
  if (url.hostname !== "velog.io" && url.hostname !== "www.velog.io") return null;
  return url.pathname.match(/^\/@([a-zA-Z0-9_-]+)(?:\/|$)/)?.[1] ?? null;
}
