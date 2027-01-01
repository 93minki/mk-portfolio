import type { Route } from "./+types/admin.experiences._index";
import { Form, Link, redirect, useNavigation, useSearchParams } from "react-router";
import { useMemo } from "react";
import { db } from "~/lib/db.server";
import { requireAdmin } from "~/utils/auth";
import type { Experience } from "~/types/experience";
import { readForm, splitEntries, structuredInput, validateExperience } from "~/lib/portfolio/admin";
import { parseTechTags } from "~/lib/portfolio/parsers";
import { formatExperiencePeriod } from "~/lib/portfolio/main";
import { Feedback, Field, Input, Section, Submit, buttonClass, inputClass, editButtonClass, dangerButtonClass } from "~/components/admin/FormFields";
import ExperienceRows, { type RelatedProject } from "~/components/admin/ExperienceRows";

export const loader = async ({ request }: Route.LoaderArgs) => {
  await requireAdmin(request);
  const id = new URL(request.url).searchParams.get("edit");
  return {
    experiences: db.prepare("SELECT * FROM experiences ORDER BY order_index, start_date DESC").all() as Experience[],
    editing: id ? db.prepare("SELECT * FROM experiences WHERE id = ?").get(id) as Experience | undefined : null,
    projects: db.prepare("SELECT content_key, title FROM projects WHERE content_key IS NOT NULL ORDER BY title").all() as RelatedProject[],
  };
};
export const action = async ({ request }: Route.ActionArgs) => {
  await requireAdmin(request);
  const values = readForm(await request.formData());
  const action = values._action;
  try {
    if (action === "delete") {
      const result = db.prepare("DELETE FROM experiences WHERE id = ?").run(values.experienceId || null);
      if (!result.changes) return { error: "경력을 찾을 수 없습니다.", values };
      return redirect(`/admin/experiences?saved=${Date.now()}`);
    }
    if (action !== "add" && action !== "update") return { error: "올바르지 않은 요청입니다.", values };
    const keys = (db.prepare("SELECT content_key FROM projects WHERE content_key IS NOT NULL").all() as { content_key: string }[]).map(row => row.content_key);
    const errors = validateExperience(values, keys);
    if (Object.keys(errors).length) return { errors, values };
    const fields = ["company_name", "position", "description", "start_date", "end_date", "is_current", "location", "order_index", "summary", "tech_tags", "achievements", "work_groups"];
    const bindings = [values.company_name.trim(), values.position.trim(), values.description || null, values.start_date, values.is_current === "on" ? null : values.end_date || null, values.is_current === "on" ? 1 : 0, values.location || null, Number(values.order_index), values.summary || null, JSON.stringify(splitEntries(values.tech_tags || "")), structuredInput("achievements", values.achievements || ""), structuredInput("work_groups", values.work_groups || "")];
    if (action === "update") {
      const result = db.prepare(`UPDATE experiences SET ${fields.map(key => `${key} = ?`).join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(...bindings, values.experienceId || null);
      if (!result.changes) return { error: "경력을 찾을 수 없습니다.", values };
    } else db.prepare(`INSERT INTO experiences (${fields.join(", ")}) VALUES (${fields.map(() => "?").join(", ")})`).run(...bindings);
    return redirect(`/admin/experiences?saved=${Date.now()}`);
  } catch { return { error: "경력 저장 중 오류가 발생했습니다.", values }; }
};
export default function Experiences({ loaderData, actionData }: Route.ComponentProps) {
  const { experiences, editing, projects } = loaderData;
  const [params] = useSearchParams();
  const saved = params.get("saved");
  const result = useMemo(() => actionData || (saved ? { success: true } : undefined), [actionData, saved]);
  const busy = useNavigation().state !== "idle";
  const values = actionData?.values?._action === "delete" ? undefined : actionData?.values;
  const errors = actionData && "errors" in actionData ? actionData.errors || {} : {};
  const value = (key: keyof Experience, fallback = "") => values?.[key] ?? String(editing?.[key] ?? fallback);
  const identity = values?.experienceId || editing?.id;
  return <div className="p-4 sm:p-6"><h1 className="mb-6 text-2xl font-bold text-foreground">경력 관리</h1><Feedback result={result} />
    <div className="mb-8 space-y-3">{experiences.map(experience => <article key={experience.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4 text-foreground"><div className="min-w-0 wrap-anywhere"><h2 className="font-semibold">{experience.company_name}</h2><p>{experience.position}</p><p className="text-sm text-secondary-foreground">{formatExperiencePeriod(experience)} · 순서 {experience.order_index}</p></div><div className="flex gap-2"><Link to={`?edit=${experience.id}`} className={editButtonClass}>수정</Link><Form method="post" onSubmit={event => { if (!confirm("경력을 삭제하시겠습니까?")) event.preventDefault(); }}><input type="hidden" name="_action" value="delete" /><input type="hidden" name="experienceId" value={experience.id} /><button type="submit" disabled={busy} className={dangerButtonClass}>삭제</button></Form></div></article>)}</div>
    <Form key={`${identity || "new"}-${saved}`} method="post" className="space-y-8">
      <h2 className="text-xl font-semibold text-foreground">{identity ? "경력 수정" : "새 경력 추가"}</h2>
      <input type="hidden" name="_action" value={identity ? "update" : "add"} /><input type="hidden" name="experienceId" value={identity || ""} />
      <Section title="기본 정보">
        <Input name="company_name" label="회사명 *" required defaultValue={value("company_name")} error={errors.company_name} />
        <Input name="position" label="직무 *" required defaultValue={value("position")} error={errors.position} />
        <div className="grid gap-4 sm:grid-cols-2"><Input name="start_date" label="시작일 *" type="month" required defaultValue={value("start_date")} error={errors.start_date} /><Input name="end_date" label="종료일" type="month" defaultValue={value("end_date")} error={errors.end_date} /></div>
        <label className="flex items-center gap-2 text-foreground"><input type="checkbox" name="is_current" defaultChecked={values ? values.is_current === "on" : !!editing?.is_current} />현재 근무 중 (종료일은 저장하지 않음)</label>
        <Input name="location" label="근무지" defaultValue={value("location")} />
        <Input name="order_index" label="표시 순서" type="number" required step="1" defaultValue={value("order_index", "0")} error={errors.order_index} />
      </Section>
      <Section title="요약 및 기술">
        <Field name="summary" label="직무 요약"><textarea id="summary" name="summary" rows={3} defaultValue={value("summary")} className={inputClass} /></Field>
        <Field name="tech_tags" label="기술 태그" hint="쉼표 또는 줄바꿈으로 구분하세요."><textarea id="tech_tags" name="tech_tags" rows={3} defaultValue={values?.tech_tags ?? parseTechTags(editing?.tech_tags).join(", ")} className={inputClass} /></Field>
      </Section>
      <Section title="성과 및 근거"><ExperienceRows kind="achievements" projects={projects} initial={value("achievements", "[]")} error={errors.achievements} /></Section>
      <Section title="업무 그룹"><ExperienceRows kind="work_groups" initial={value("work_groups", "[]")} projects={projects} error={errors.work_groups} /></Section>
      <Section title="기존 업무 설명"><Field name="description" label="일반 텍스트 업무 설명" hint="업무 그룹이 없으면 이 내용이 공개됩니다. 기존 설명은 그대로 보관됩니다."><textarea id="description" name="description" rows={8} defaultValue={value("description")} className={inputClass} /></Field></Section>
      <div className="flex flex-wrap gap-3"><Submit>{identity ? "수정 저장" : "경력 추가"}</Submit>{identity && <Link to="/admin/experiences" className={buttonClass}>취소</Link>}</div>
    </Form>
  </div>;
}
