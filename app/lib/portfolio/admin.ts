import { parseAchievements, parseDiagrams, parseWorkGroups } from "./parsers.ts";
import { formatProjectDate, safeHttpUrl } from "./project.ts";
import { PROJECT_CATEGORIES, SKILL_CATEGORIES } from "../../utils/categories.ts";

export type FormValues = Record<string, string>;
export type FormResult = { errors?: FormValues; values?: FormValues; success?: boolean; error?: string; action?: string };
export const DISPLAY_OPTIONS = [["professional", "실무 프로젝트"], ["personal", "개인 프로젝트"], ["research_other", "기술 연구 및 기타 프로젝트"], ["hidden", "숨김"]];
export const DEVELOPMENT_OPTIONS = [["unknown", "미확인"], ["completed", "개발 완료"], ["in_progress", "개발 중"], ["discontinued", "개발 중단"]];
export const DEPLOYMENT_OPTIONS = [["unknown", "미확인"], ["deployed", "서비스 배포"], ["field_used", "현장 사용 경험"], ["store_published", "스토어 공개"], ["not_deployed", "미배포"], ["retired", "배포 중단"], ["internal_use", "사내 업무 활용"], ["poc", "PoC · 운영 미적용"]];
export const SECTION_FIELDS = [["experience", "경력"], ["skills", "기술"], ["projects", "프로젝트"]];
export function readForm(form: FormData): FormValues {
  return Object.fromEntries([...form.entries()].filter((entry): entry is [string, string] => typeof entry[1] === "string").map(([key, value]) => [key, value.replace(/\r\n?/g, "\n")]));
}
export function splitEntries(text: string, linesOnly = false): string[] {
  return text.split(linesOnly ? /\r?\n/ : /[,\r\n]/).map(value => value.trim()).filter(Boolean);
}
export function parseImageEntries(text: string) {
  return splitEntries(text, true).map(line => {
    const separator = line.indexOf("|");
    const src = (separator < 0 ? line : line.slice(0, separator)).trim();
    const alt = separator < 0 ? "" : line.slice(separator + 1).trim();
    return alt ? { src, alt } : src;
  });
}
export function moveRow<T>(rows: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (index < 0 || index >= rows.length || target < 0 || target >= rows.length) return rows;
  const result = [...rows];
  [result[index], result[target]] = [result[target], result[index]];
  return result;
}
// Public parsers deliberately tolerate corrupt DB data. Writes must reject *any*
// discarded field/row, including nested diagram steps, rather than silently lose it.
function canonical(value: unknown): unknown {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, canonical(item)]));
  return value;
}
export function structuredInput(kind: "achievements" | "work_groups" | "diagrams", text: string) {
  const labels = { achievements: "성과 (항목·값·근거 모두 필수)", work_groups: "업무 그룹 (제목·업무 항목 필수)", diagrams: "개념도 (종류·제목·설명 및 각 단계 필수)" };
  let raw: unknown;
  try { raw = JSON.parse(text.trim() || "[]"); } catch { throw new Error(`${labels[kind]}: 올바른 JSON 배열을 입력하세요.`); }
  const parsed = { achievements: parseAchievements, work_groups: parseWorkGroups, diagrams: parseDiagrams }[kind](raw);
  if (!Array.isArray(raw) || JSON.stringify(canonical(raw)) !== JSON.stringify(canonical(parsed))) throw new Error(`${labels[kind]}: 지원하지 않거나 누락된 값이 있습니다. 모든 항목을 확인하세요.`);
  return JSON.stringify(parsed);
}
export function orderError(value: string | undefined): string | undefined {
  return value !== undefined && /^-?\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? undefined : "순서는 정수로 입력하세요.";
}
function enumError(errors: FormValues, values: FormValues, key: string, allowed: string[], label: string) {
  if (!allowed.includes(values[key])) errors[key] = `${label}: 지원하는 항목을 선택하세요.`;
}
function dateErrors(errors: FormValues, values: FormValues, start: string, end: string, monthOnly = false) {
  for (const key of [start, end]) if (values[key] && (!formatProjectDate(values[key]) || (monthOnly && values[key].length !== 7))) errors[key] = monthOnly ? "날짜는 유효한 YYYY-MM 형식으로 입력하세요." : "날짜는 유효한 YYYY-MM 또는 YYYY-MM-DD 형식으로 입력하세요.";
  if (!errors[start] && !errors[end] && values[start] && values[end] && values[start].slice(0, 7) > values[end].slice(0, 7)) errors[end] = "종료일은 시작일 이후여야 합니다.";
  if (!errors[start] && !errors[end] && values[start]?.length === 10 && values[end]?.length === 10 && values[start] > values[end]) errors[end] = "종료일은 시작일 이후여야 합니다.";
}
export function validateProject(values: FormValues, legacyCategory?: string) {
  const errors: FormValues = {};
  for (const [key, label] of [["title", "제목"], ["description", "카드 소개"], ["tech_stack", "기술 스택"]]) if (!values[key]?.trim()) errors[key] = `${label}을 입력하세요.`;
  if (!splitEntries(values.tech_stack || "").length) errors.tech_stack = "기술 스택을 하나 이상 입력하세요.";
  enumError(errors, values, "category", [...PROJECT_CATEGORIES.map(item => item.value), ...(legacyCategory ? [legacyCategory] : [])], "분류");
  for (const [key, options, label] of [["display_group", DISPLAY_OPTIONS, "공개 그룹"], ["development_status", DEVELOPMENT_OPTIONS, "개발 상태"], ["deployment_status", DEPLOYMENT_OPTIONS, "배포 상태"]] as const) enumError(errors, values, key, options.map(item => item[0]), label);
  enumError(errors, values, "description_format", ["plain", "markdown"], "본문 형식");
  enumError(errors, values, "status", ["completed", "in_progress", "archived"], "기존 진행 상태");
  const order = orderError(values.order_index); if (order) errors.order_index = order;
  dateErrors(errors, values, "started_at", "ended_at");
  for (const key of ["github_url", "demo_url"]) if (values[key] && !safeHttpUrl(values[key])) errors[key] = "사용자 정보가 없는 올바른 http(s) URL을 입력하세요.";
  if (parseImageEntries(values.image_url || "").some(image => { const url = typeof image === "string" ? image : image.src; return !safeHttpUrl(url) && !/^\/(?!\/)[^\s\\]*$/.test(url); })) errors.image_url = "이미지는 http(s) URL 또는 /로 시작하는 사이트 경로를 한 줄에 하나씩 입력하세요.";
  try { structuredInput("diagrams", values.diagrams || ""); } catch (error) { errors.diagrams = (error as Error).message; }
  return errors;
}
function invalidWorkGroupUrl(text: string | undefined) {
  try {
    const raw: unknown = JSON.parse(text?.trim() || "[]");
    return Array.isArray(raw) && raw.some(group => group && typeof group === "object" && ["blog_url", "github_url"].some(key => {
      const url = (group as Record<string, unknown>)[key];
      return url !== undefined && !safeHttpUrl(url);
    }));
  } catch { return false; }
}
export function validateExperience(values: FormValues, projectKeys: string[]) {
  const errors: FormValues = {};
  for (const [key, label] of [["company_name", "회사명"], ["position", "직무"], ["start_date", "시작일"]]) if (!values[key]?.trim()) errors[key] = `${label}을 입력하세요.`;
  dateErrors(errors, { ...values, end_date: values.is_current === "on" ? "" : values.end_date }, "start_date", "end_date", true);
  const order = orderError(values.order_index); if (order) errors.order_index = order;
  for (const key of ["achievements", "work_groups"] as const) {
    if (key === "work_groups" && invalidWorkGroupUrl(values[key])) { errors[key] = "블로그·GitHub 링크는 http(s)로 시작하는 올바른 URL로 입력하세요."; continue; }
    try {
      structuredInput(key, values[key] || "");
      if ((key === "work_groups" ? parseWorkGroups(values[key]) : parseAchievements(values[key])).some(group => group.project_key && !projectKeys.includes(group.project_key))) errors[key] = "관련 프로젝트가 존재하지 않습니다. 다른 프로젝트 또는 없음을 선택하세요.";
    } catch (error) { errors[key] = (error as Error).message; }
  }
  return errors;
}
export function validateSkill(values: FormValues, groupIds: number[], legacyCategory?: string) {
  const errors: FormValues = {};
  if (!values.name?.trim()) errors.name = "기술 이름을 입력하세요.";
  enumError(errors, values, "category", [...SKILL_CATEGORIES.map(item => item.value), ...(legacyCategory ? [legacyCategory] : [])], "분류");
  if (!/^[1-4]$/.test(values.proficiency || "")) errors.proficiency = "숙련도는 1부터 4까지 선택하세요.";
  if (values.group_id && (!/^\d+$/.test(values.group_id) || !groupIds.includes(Number(values.group_id)))) errors.group_id = "존재하는 기술 그룹을 선택하세요.";
  const order = orderError(values.order_index); if (order) errors.order_index = order;
  return errors;
}
export function validateSkillGroup(values: FormValues) {
  const errors: FormValues = {};
  if (!values.label?.trim()) errors.label = "그룹 이름을 입력하세요.";
  if (!/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(values.group_key || "")) errors.group_key = "그룹 키는 영문 소문자·숫자와 중간의 - 또는 _로 입력하세요.";
  enumError(errors, values, "tier", ["core", "additional"], "그룹 구분");
  const order = orderError(values.order_index); if (order) errors.order_index = order;
  return errors;
}
export function validatePersonalInfo(values: FormValues) {
  const errors: FormValues = {};
  if (!values.name?.trim()) errors.name = "이름을 입력하세요.";
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = "올바른 이메일 주소를 입력하세요.";
  for (const key of ["github", "velog"]) if (values[key] && !safeHttpUrl(values[key])) errors[key] = "올바른 http(s) URL을 입력하세요.";
  return errors;
}
export const PROJECT_COLUMNS = ["title", "subtitle", "description", "long_description", "image_url", "tech_stack", "dev_tools", "github_url", "demo_url", "demo_label", "category", "featured", "status", "order_index", "display_group", "development_status", "deployment_status", "status_label", "started_at", "ended_at", "period_label", "role", "description_format", "diagrams"] as const;
export function projectBindings(values: FormValues): Record<typeof PROJECT_COLUMNS[number], string | number | null> {
  const result = Object.fromEntries(PROJECT_COLUMNS.map(key => [key, values[key] || null])) as Record<typeof PROJECT_COLUMNS[number], string | number | null>;
  result.featured = values.featured === "on" ? 1 : 0;
  result.order_index = Number(values.order_index);
  for (const key of ["tech_stack", "dev_tools"] as const) result[key] = JSON.stringify(splitEntries(values[key] || ""));
  result.image_url = JSON.stringify(parseImageEntries(values.image_url || ""));
  result.diagrams = structuredInput("diagrams", values.diagrams || "");
  return result;
}
