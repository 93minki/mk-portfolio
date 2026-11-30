import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import Database from "better-sqlite3";
import { migrate } from "../app/db/migrations.mjs";
import { backupDatabase, parseOptions } from "./db-backup.mjs";

class ContentError extends Error {}
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const text = value => typeof value === "string";
const nonempty = value => text(value) && value.trim().length > 0;
const strings = value => Array.isArray(value) && value.every(nonempty);
const nullableText = value => value === null || text(value);
const integer = Number.isSafeInteger;
const boolean = value => typeof value === "boolean";
const oneOf = values => value => values.includes(value);
const nullable = validator => value => value === null || validator(value);
const steps = value => Array.isArray(value) && value.length > 0 && value.every(item =>
  object(item) && nonempty(item.label) && (item.detail === undefined || text(item.detail)));
const diagrams = value => Array.isArray(value) && value.every(item => {
  if (!object(item) || !nonempty(item.title) || !nonempty(item.caption) || (item.section !== undefined && !text(item.section))) return false;
  if (item.kind === "flow") return steps(item.steps);
  if (item.kind === "layers") return steps(item.layers);
  return item.kind === "compare" && Array.isArray(item.columns) && item.columns.length >= 2 &&
    item.columns.every(column => object(column) && nonempty(column.label) && steps(column.steps));
});
const workGroups = value => Array.isArray(value) && value.every(item => object(item) && nonempty(item.title) &&
  strings(item.items) && item.items.length > 0 && (item.project_key === undefined || nonempty(item.project_key)) &&
  ["blog_url", "github_url"].every(key => item[key] === undefined || (typeof item[key] === "string" && /^https?:\/\/\S+$/i.test(item[key]) && URL.canParse(item[key]))));
const achievements = value => Array.isArray(value) && value.every(item => object(item) &&
  nonempty(item.label) && nonempty(item.value) && nonempty(item.evidence));
const date = value => {
  if (!text(value) || !/^\d{4}-\d{2}(-\d{2})?$/.test(value)) return false;
  const parsed = new Date(value.length === 7 ? `${value}-01T00:00:00Z` : `${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) && !value.startsWith("0000");
};
const projectFields = {
  content_key: nonempty, title: nonempty, subtitle: nullableText, description: text, long_description: nullableText,
  image_url: value => value === null || text(value) || strings(value), tech_stack: strings,
  github_url: nullableText, demo_url: nullableText, category: nonempty, featured: boolean,
  status: oneOf(["completed", "in_progress", "archived"]), order_index: integer,
  started_at: nullable(date), ended_at: nullable(date), period_label: nullableText, role: nullableText,
  development_status: nullable(oneOf(["completed", "in_progress", "discontinued", "unknown"])),
  deployment_status: nullable(oneOf(["deployed", "field_used", "store_published", "not_deployed", "retired", "internal_use", "poc", "unknown"])),
  status_label: nullableText, display_group: nullable(oneOf(["professional", "personal", "research_other", "hidden"])),
  description_format: nullable(oneOf(["plain", "markdown"])), dev_tools: nullable(strings), demo_label: nullableText, diagrams: nullable(diagrams),
};
const experienceFields = {
  company_name: nonempty, position: nonempty, description: nullableText, start_date: date, end_date: nullable(date),
  is_current: boolean, location: nullableText, order_index: integer, summary: nullableText,
  work_groups: nullable(workGroups), achievements: nullable(achievements), tech_tags: nullable(strings),
};
const groupFields = { group_key: nonempty, label: nonempty, description: nullableText, tier: oneOf(["core", "additional"]), order_index: integer };
const skillFields = { name: nonempty, aliases: strings, icon_name: nullableText };
const personalKeys = new Set(["name", "title", "hero_title", "bio", "hero_keywords", "email", "location", "github", "velog",
  "section_experience_title", "section_experience_subtitle", "section_skills_title", "section_skills_subtitle", "section_projects_title", "section_projects_subtitle"]);

function validateFields(value, fields, required, path) {
  if (!object(value)) throw new ContentError(`Invalid object: ${path}`);
  for (const key of required) {
    if (!Object.hasOwn(value, key)) throw new ContentError(`Missing field: ${path}.${key}`);
  }
  for (const [key, fieldValue] of Object.entries(value)) {
    // Never echo unknown keys or field values (they may contain sensitive content).
    if (!Object.hasOwn(fields, key)) throw new ContentError(`Unknown field in ${path}`);
    if (!fields[key](fieldValue)) throw new ContentError(`Invalid field: ${path}.${key}`);
  }
}

export function validateContent(content) {
  validateFields(content, { version: value => value === 1, personal_info: object, experiences: Array.isArray, skill_groups: Array.isArray, projects: Array.isArray }, ["version"], "content");
  if (content.personal_info) {
    for (const [key, value] of Object.entries(content.personal_info)) {
      if (!personalKeys.has(key)) throw new ContentError("Unsupported personal_info key.");
      if (!(key === "hero_keywords" ? strings(value) : text(value))) throw new ContentError(`Invalid personal_info.${key}`);
    }
  }
  content.projects?.forEach((project, index) => validateFields(project,
    { ...projectFields, match_titles: strings, create_if_missing: boolean, preserve_content: boolean },
    ["content_key"], `projects[${index}]`));
  content.experiences?.forEach((experience, index) => validateFields(experience,
    { ...experienceFields, match_company: value => strings(value) && value.length > 0 }, ["match_company"], `experiences[${index}]`));
  content.skill_groups?.forEach((group, index) => {
    validateFields(group, { ...groupFields, skills: Array.isArray }, ["group_key", "label", "skills"], `skill_groups[${index}]`);
    group.skills.forEach((skill, skillIndex) => validateFields(skill, skillFields, ["name"], `skill_groups[${index}].skills[${skillIndex}]`));
  });
  return content;
}

function valuesFor(entity, fields) {
  return Object.fromEntries(Object.keys(fields).filter(key => Object.hasOwn(entity, key)).map(key => {
    const value = entity[key];
    return [key, Array.isArray(value) ? JSON.stringify(value) : typeof value === "boolean" ? Number(value) : value];
  }));
}
function conflict(entity) { throw new ContentError(`conflict: ${entity}; transaction rolled back.`); }
function matchNames(db, table, field, names, entity) {
  const unique = [...new Set(names)];
  if (!unique.length) return undefined;
  const rows = db.prepare(`SELECT * FROM ${table} WHERE ${field} IN (${unique.map(() => "?").join(",")})`).all(...unique);
  if (rows.length > 1) conflict(entity);
  return rows[0];
}
function claim(seen, key, entity) {
  if (seen.has(key)) conflict(entity);
  seen.add(key);
}
function save(db, table, existing, values, entity, report, primaryKey = "id") {
  if (!existing) {
    const keys = Object.keys(values);
    const result = db.prepare(`INSERT INTO ${table} (${keys.join(",")}) VALUES (${keys.map(() => "?").join(",")})`).run(...Object.values(values));
    report.push({ entity, id: primaryKey === "id" ? Number(result.lastInsertRowid) : undefined, status: "created" });
    return Number(result.lastInsertRowid);
  }
  const changed = Object.keys(values).filter(key => values[key] !== existing[key]);
  if (changed.length) db.prepare(`UPDATE ${table} SET ${changed.map(key => `${key} = ?`).join(",")}, updated_at = CURRENT_TIMESTAMP WHERE ${primaryKey} = ?`)
    .run(...changed.map(key => values[key]), existing[primaryKey]);
  report.push({ entity, id: primaryKey === "id" ? existing.id : undefined, status: changed.length ? "updated" : "unchanged", ...(changed.length ? { fields: changed } : {}) });
  return existing.id;
}

/** No logs until the entire transaction succeeds; no partial-success output. */
export function applyContent(db, input) {
  const content = validateContent(input);
  return db.transaction(() => {
    migrate(db);
    const report = [];
    for (const [key, value] of Object.entries(content.personal_info ?? {})) {
      const existing = db.prepare("SELECT * FROM personal_info WHERE key = ?").get(key);
      save(db, "personal_info", existing, { key, value: Array.isArray(value) ? JSON.stringify(value) : value }, `personal_info.${key}`, report, "key");
    }
    const seenExperiences = new Set();
    for (const [index, experience] of (content.experiences ?? []).entries()) {
      const entity = `experiences[${index}]`;
      const existing = matchNames(db, "experiences", "company_name", [...experience.match_company, ...(experience.company_name ? [experience.company_name] : [])], entity);
      if (!existing) { report.push({ entity, status: "skipped", reason: "no match" }); continue; }
      claim(seenExperiences, existing.id, entity);
      save(db, "experiences", existing, valuesFor(experience, experienceFields), entity, report);
    }
    const seenGroups = new Set();
    const seenSkills = new Set();
    for (const [index, group] of (content.skill_groups ?? []).entries()) {
      const entity = `skill_groups[${index}]`;
      claim(seenGroups, group.group_key, entity);
      const existing = db.prepare("SELECT * FROM skill_groups WHERE group_key = ?").get(group.group_key);
      const groupId = save(db, "skill_groups", existing, valuesFor(group, groupFields), entity, report);
      for (const [order, skill] of group.skills.entries()) {
        const skillEntity = `${entity}.skills[${order}]`;
        const oldSkill = matchNames(db, "skills", "name", [skill.name, ...(skill.aliases ?? [])], skillEntity);
        if (oldSkill) claim(seenSkills, oldSkill.id, skillEntity);
        // Existing icon/proficiency/category are intentionally preserved, even if an icon is supplied.
        const values = { name: skill.name, group_id: groupId, order_index: order };
        if (!oldSkill) Object.assign(values, { category: "others", icon_name: skill.icon_name ?? null });
        const id = save(db, "skills", oldSkill, values, skillEntity, report);
        if (!oldSkill) seenSkills.add(id);
      }
    }
    if (content.skill_groups !== undefined) {
      for (const skill of db.prepare("SELECT * FROM skills ORDER BY id").all()) {
        if (!seenSkills.has(skill.id)) save(db, "skills", skill, { group_id: null }, "skills.unlisted", report);
      }
    }
    const seenProjects = new Set();
    const seenKeys = new Set();
    for (const [index, project] of (content.projects ?? []).entries()) {
      const entity = `projects[${index}]`;
      claim(seenKeys, project.content_key, entity);
      const existing = db.prepare("SELECT * FROM projects WHERE content_key = ?").get(project.content_key) ??
        matchNames(db, "projects", "title", [...(project.match_titles ?? []), ...(project.title ? [project.title] : [])], entity);
      if (existing) {
        claim(seenProjects, existing.id, entity);
        if (existing.content_key && existing.content_key !== project.content_key) conflict(entity);
      }
      if (!existing && (project.preserve_content || !project.create_if_missing)) {
        report.push({ entity, status: "skipped", reason: "no match" }); continue;
      }
      const fields = project.preserve_content
        ? {
            // Placement/status metadata only; title, body, stack, images, links and dates stay untouched.
            content_key: nonempty,
            display_group: projectFields.display_group,
            deployment_status: projectFields.deployment_status,
            development_status: projectFields.development_status,
            status_label: projectFields.status_label,
            order_index: projectFields.order_index,
            featured: projectFields.featured,
          }
        : projectFields;
      const values = valuesFor(project, fields);
      if (!existing && !["title", "description", "tech_stack", "category"].every(key => Object.hasOwn(values, key))) {
        throw new ContentError(`Missing required creation fields: ${entity}; transaction rolled back.`);
      }
      const id = save(db, "projects", existing, values, entity, report);
      if (!existing) seenProjects.add(id);
    }
    return report;
  }).immediate();
}

export async function updatePortfolio({ dbPath, content, apply = false }) {
  validateContent(content);
  let temporary;
  let db;
  try {
    let target = dbPath;
    if (!apply) {
      temporary = mkdtempSync(join(tmpdir(), "portfolio-content-"));
      target = join(temporary, "snapshot.sqlite");
      await backupDatabase(dbPath, target);
    }
    db = new Database(target, { fileMustExist: true });
    db.pragma("foreign_keys = ON");
    const previousVersion = db.pragma("user_version", { simple: true });
    const changes = applyContent(db, content);
    return { mode: apply ? "apply" : "dry-run", previousVersion, version: db.pragma("user_version", { simple: true }), changes };
  } finally {
    db?.close();
    if (temporary) rmSync(temporary, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const options = parseOptions(process.argv.slice(2), ["--db", "--content"], ["--apply", "--dry-run"]);
    if (!options["--db"] || (options["--apply"] && options["--dry-run"])) throw new ContentError("Use --db <existing-file> and at most one of --dry-run / --apply.");
    let content;
    try {
      content = JSON.parse(readFileSync(options["--content"] ?? new URL("../content/portfolio-renewal.json", import.meta.url), "utf8"));
    } catch {
      throw new ContentError("Content file cannot be read or is not valid JSON.");
    }
    const result = await updatePortfolio({ dbPath: options["--db"], content, apply: options["--apply"] === true });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error instanceof ContentError ? error.message : "Database operation failed; no content changes committed. Check DB path, permissions, schema and constraints.");
    process.exitCode = 1;
  }
}
