/** DB JSON is untrusted: non-arrays and malformed values always become []. */
export function parseJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parseStringArray(value: unknown): string[] {
  return parseJsonArray(value).filter((item): item is string => typeof item === "string")
    .map(item => item.trim()).filter(Boolean);
}

export const parseTechStack = parseStringArray;
export const parseDevTools = parseStringArray;
export const parseHeroKeywords = parseStringArray;
export const parseTechTags = parseStringArray;

export interface ProjectImage { src: string; alt?: string }
export function parseImages(value: unknown): ProjectImage[] {
  let items: unknown = value;
  if (typeof value === "string") {
    const text = value.trim();
    if (!text) return [];
    try { items = JSON.parse(text); } catch {
      if (["[", "{", '"', "'"].includes(text[0])) return [];
      items = text.split(/\r?\n/);
    }
  }
  if (!Array.isArray(items)) return [];
  return items.flatMap(item => {
    if (typeof item === "string") return item.trim() ? [{ src: item.trim() }] : [];
    if (!record(item) || !nonempty(item.src)) return [];
    return [{ src: item.src.trim(), ...(nonempty(item.alt) ? { alt: item.alt.trim() } : {}) }];
  });
}
export function parseImageUrls(value: unknown): string[] {
  return parseImages(value).map(image => image.src);
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function nonempty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export interface DiagramStep { label: string; detail?: string }
export interface DiagramColumn { label: string; steps: DiagramStep[] }
interface DiagramBase { title: string; caption: string; section?: string }
export type Diagram = DiagramBase & (
  | { kind: "flow"; steps: DiagramStep[] }
  | { kind: "compare"; columns: DiagramColumn[] }
  | { kind: "layers"; layers: DiagramStep[] }
);

function parseSteps(value: unknown): DiagramStep[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => {
    if (!record(item) || !nonempty(item.label) || (item.detail !== undefined && typeof item.detail !== "string")) return [];
    return [{ label: item.label, ...(item.detail !== undefined ? { detail: item.detail } : {}) }];
  });
}

export function parseDiagrams(value: unknown): Diagram[] {
  const result: Diagram[] = [];
  for (const item of parseJsonArray(value)) {
    if (!record(item) || !nonempty(item.title) || !nonempty(item.caption) ||
      (item.section !== undefined && typeof item.section !== "string")) continue;
    const base = { title: item.title, caption: item.caption, ...(item.section !== undefined ? { section: item.section } : {}) };
    if (item.kind === "flow") {
      const steps = parseSteps(item.steps);
      if (steps.length) result.push({ ...base, kind: "flow", steps });
    } else if (item.kind === "layers") {
      const layers = parseSteps(item.layers);
      if (layers.length) result.push({ ...base, kind: "layers", layers });
    } else if (item.kind === "compare" && Array.isArray(item.columns)) {
      const columns = item.columns.flatMap(column => {
        if (!record(column) || !nonempty(column.label)) return [];
        const steps = parseSteps(column.steps);
        return steps.length ? [{ label: column.label, steps }] : [];
      });
      if (columns.length >= 2) result.push({ ...base, kind: "compare", columns });
    }
  }
  return result;
}

export interface WorkGroup { title: string; items: string[]; project_key?: string; blog_url?: string; github_url?: string }
const WORK_GROUP_URL_KEYS = ["blog_url", "github_url"] as const;
const httpUrl = (value: unknown) => typeof value === "string" && /^https?:\/\/[^\s\\]+$/i.test(value.trim()) && URL.canParse(value.trim());
export interface Achievement { label: string; value: string; evidence: string; project_key?: string }

export function parseWorkGroups(value: unknown): WorkGroup[] {
  return parseJsonArray(value).flatMap(item => {
    if (!record(item) || !nonempty(item.title) || !Array.isArray(item.items) ||
      (item.project_key !== undefined && !nonempty(item.project_key)) ||
      WORK_GROUP_URL_KEYS.some(key => item[key] !== undefined && !httpUrl(item[key]))) return [];
    const items = parseStringArray(item.items);
    const urls = Object.fromEntries(WORK_GROUP_URL_KEYS.flatMap(key => item[key] !== undefined ? [[key, (item[key] as string).trim()]] : []));
    return items.length ? [{ title: item.title, items, ...(item.project_key !== undefined ? { project_key: item.project_key } : {}), ...urls }] : [];
  });
}

export function parseAchievements(value: unknown): Achievement[] {
  return parseJsonArray(value).flatMap(item => {
    if (!record(item) || !nonempty(item.label) || !nonempty(item.value) || !nonempty(item.evidence)) return [];
    return [{ label: item.label, value: item.value, evidence: item.evidence, ...(nonempty(item.project_key) ? { project_key: item.project_key } : {}) }];
  });
}
