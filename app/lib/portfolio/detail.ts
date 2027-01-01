import type { Project } from "../../types/project.ts";
import { parseDevTools, parseDiagrams, parseImages, parseTechStack } from "./parsers.ts";
import { formatProjectPeriod, getProjectCategoryLabel, getProjectLinks, getProjectStatusLabel } from "./project.ts";
import { safeMarkdownUrl } from "./markdown.ts";

export type DetailProjectRow = Pick<Project,
  "title" | "subtitle" | "description" | "long_description" | "description_format" |
  "category" | "status" | "role" | "started_at" | "ended_at" | "period_label" |
  "development_status" | "deployment_status" | "status_label" |
  "github_url" | "demo_url" | "demo_label" | "image_url" | "tech_stack" | "dev_tools" | "diagrams"
>;

/** Explicit public projection: rejected links and storage/admin fields never reach hydration. */
export function prepareProjectDetail(row: DetailProjectRow) {
  const links = getProjectLinks(row);
  return {
    title: row.title,
    subtitle: row.subtitle || null,
    description: row.description || "",
    body: row.long_description || "",
    format: row.description_format === "markdown" ? "markdown" : "plain",
    categoryLabel: getProjectCategoryLabel(row.category),
    statusLabel: [row.status_label, row.development_status, row.deployment_status, row.status].some(value => value?.trim()) ? getProjectStatusLabel(row) : null,
    positiveStatus: ["deployed", "field_used", "store_published", "internal_use"].includes(row.deployment_status ?? ""),
    role: row.role?.trim() || null,
    period: formatProjectPeriod(row),
    links: [links.github, links.demo].filter((link): link is { href: string; label: string } => link !== null),
    images: parseImages(row.image_url).filter(image => safeMarkdownUrl(image.src) && !/^mailto:/i.test(image.src)),
    techStack: parseTechStack(row.tech_stack),
    devTools: parseDevTools(row.dev_tools),
    diagrams: parseDiagrams(row.diagrams),
  };
}
