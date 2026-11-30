import { PROJECT_CATEGORIES } from "../../utils/categories.ts";

export function formatProjectDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}(-\d{2})?$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1 || month < 1 || month > 12) return null;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day !== undefined && (day < 1 || day > days[month - 1])) return null;
  return value.replaceAll("-", ".");
}

export function formatProjectPeriod(project: { started_at?: string | null; ended_at?: string | null; period_label?: string | null }): string | null {
  if (project.period_label?.trim()) return project.period_label.trim();
  const start = formatProjectDate(project.started_at);
  const end = formatProjectDate(project.ended_at);
  // A missing end date does not assert that development is ongoing.
  if (start && end) return start === end ? start : `${start} ~ ${end}`;
  return start || end;
}

const developmentLabels: Record<string, string> = {
  completed: "개발 완료", in_progress: "개발 중", discontinued: "개발 중단", unknown: "상태 미확인",
};
const deploymentLabels: Record<string, string> = {
  deployed: "서비스 배포", field_used: "현장 사용 경험", store_published: "스토어 공개",
  not_deployed: "미배포", retired: "배포 중단", internal_use: "사내 업무 활용", poc: "PoC · 운영 미적용",
};
function labelFor(labels: Record<string, string>, key: string | null | undefined): string | undefined {
  return key && Object.hasOwn(labels, key) ? labels[key] : undefined;
}
export function getProjectStatusLabel(project: { status_label?: string | null; deployment_status?: string | null; development_status?: string | null; status?: string | null }): string {
  if (project.status_label?.trim()) return project.status_label.trim();
  const deployment = labelFor(deploymentLabels, project.deployment_status);
  const development = labelFor(developmentLabels, project.development_status);
  if (deployment) {
    return development && project.development_status !== "unknown" && ["not_deployed", "retired"].includes(project.deployment_status ?? "")
      ? `${development} · ${deployment}` : deployment;
  }
  if (development) return development;
  return labelFor({ completed: "개발 완료", in_progress: "개발 중", archived: "보관" }, project.status) ?? "상태 미확인";
}

export function getProjectCategoryLabel(category: string | null | undefined): string {
  return PROJECT_CATEGORIES.find(item => item.value === category)?.label ?? "기타 프로젝트";
}
export function getDisplayGroupLabel(group: string | null | undefined): string {
  return labelFor({ professional: "실무 프로젝트", personal: "개인 프로젝트", research_other: "기술 연구 및 기타 프로젝트", hidden: "비공개" }, group) ?? "기타 프로젝트";
}

export function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const hasUnsafeCharacter = [...trimmed].some(character => character.charCodeAt(0) <= 32 || character.charCodeAt(0) === 127 || character === "\\");
  if (!/^https?:\/\//i.test(trimmed) || hasUnsafeCharacter) return null;
  try {
    const url = new URL(trimmed);
    return url.hostname && !url.username && !url.password ? trimmed : null;
  } catch {
    return null;
  }
}
export function getProjectLinks(project: { demo_url?: string | null; github_url?: string | null; demo_label?: string | null; deployment_status?: string | null }) {
  const demo = ["retired", "not_deployed", "poc"].includes(project.deployment_status ?? "") ? null : safeHttpUrl(project.demo_url);
  const github = safeHttpUrl(project.github_url);
  return {
    demo: demo ? { href: demo, label: project.demo_label?.trim() || (project.deployment_status === "store_published" ? "스토어 보기" : "서비스 보기") } : null,
    github: github ? { href: github, label: "GitHub" } : null,
  };
}
