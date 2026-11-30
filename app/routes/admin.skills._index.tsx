import { useMemo } from "react";
import { Form, Link, redirect, useActionData, useLoaderData, useNavigation, useSearchParams, type ActionFunctionArgs, type LoaderFunctionArgs } from "react-router";
import { db } from "~/lib/db.server";
import { requireAdmin } from "~/utils/auth";
import type { Skill, SkillGroup } from "~/types/skill";
import { SKILL_CATEGORIES } from "~/utils/categories";
import { readForm, validateSkill, validateSkillGroup } from "~/lib/portfolio/admin";
import { Feedback, Field, Input, Select, Section, Submit, buttonClass, inputClass } from "~/components/admin/FormFields";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await requireAdmin(request);
  const params = new URL(request.url).searchParams;
  return {
    skills: db.prepare("SELECT * FROM skills ORDER BY order_index, name").all() as Skill[],
    groups: db.prepare("SELECT * FROM skill_groups ORDER BY CASE tier WHEN 'core' THEN 0 ELSE 1 END, order_index, id").all() as SkillGroup[],
    editing: params.get("edit") ? db.prepare("SELECT * FROM skills WHERE id = ?").get(params.get("edit")) as Skill | undefined : null,
    editingGroup: params.get("group") ? db.prepare("SELECT * FROM skill_groups WHERE id = ?").get(params.get("group")) as SkillGroup | undefined : null,
  };
};
export const action = async ({ request }: ActionFunctionArgs) => {
  await requireAdmin(request);
  const values = readForm(await request.formData());
  const action = values._action;
  try {
    if (action === "delete-group") {
      const result = db.transaction(() => {
        db.prepare("UPDATE skills SET group_id = NULL, updated_at = CURRENT_TIMESTAMP WHERE group_id = ?").run(values.groupId || null);
        return db.prepare("DELETE FROM skill_groups WHERE id = ?").run(values.groupId || null);
      })();
      if (!result.changes) return { error: "기술 그룹을 찾을 수 없습니다.", values };
    } else if (action === "add-group" || action === "update-group") {
      const errors = validateSkillGroup(values);
      if (db.prepare("SELECT id FROM skill_groups WHERE group_key = ? AND id != ?").get(values.group_key || "", values.groupId || 0)) errors.group_key = "이미 사용 중인 그룹 키입니다.";
      if (Object.keys(errors).length) return { errors, values };
      const bindings = [values.label.trim(), values.group_key, values.tier, values.description || null, Number(values.order_index)];
      if (action === "update-group") {
        const result = db.prepare("UPDATE skill_groups SET label = ?, group_key = ?, tier = ?, description = ?, order_index = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(...bindings, values.groupId || null);
        if (!result.changes) return { error: "기술 그룹을 찾을 수 없습니다.", values };
      } else db.prepare("INSERT INTO skill_groups (label, group_key, tier, description, order_index) VALUES (?, ?, ?, ?, ?)").run(...bindings);
    } else if (action === "delete") {
      if (!db.prepare("DELETE FROM skills WHERE id = ?").run(values.skillId || null).changes) return { error: "기술을 찾을 수 없습니다.", values };
    } else if (action === "add" || action === "update") {
      const current = action === "update" ? db.prepare("SELECT * FROM skills WHERE id = ?").get(values.skillId || null) as Skill | undefined : undefined;
      if (action === "update" && !current) return { error: "기술을 찾을 수 없습니다.", values };
      const ids = (db.prepare("SELECT id FROM skill_groups").all() as { id: number }[]).map(row => row.id);
      const errors = validateSkill(values, ids, current?.category);
      if (db.prepare("SELECT id FROM skills WHERE name = ? AND id != ?").get(values.name?.trim() || "", values.skillId || 0)) errors.name = "이미 등록된 기술 이름입니다.";
      if (Object.keys(errors).length) return { errors, values };
      const bindings = [values.name.trim(), values.category, Number(values.proficiency), values.icon_name || null, values.group_id ? Number(values.group_id) : null, Number(values.order_index)];
      if (current) db.prepare("UPDATE skills SET name = ?, category = ?, proficiency = ?, icon_name = ?, group_id = ?, order_index = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(...bindings, current.id);
      else db.prepare("INSERT INTO skills (name, category, proficiency, icon_name, group_id, order_index) VALUES (?, ?, ?, ?, ?, ?)").run(...bindings);
    } else return { error: "올바르지 않은 요청입니다.", values };
    return redirect(`/admin/skills?saved=${Date.now()}`);
  } catch { return { error: "기술 정보 저장 중 오류가 발생했습니다.", values }; }
};
export default function Skills() {
  const { skills, groups, editing, editingGroup } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const [params] = useSearchParams();
  const saved = params.get("saved");
  const result = useMemo(() => actionData || (saved ? { success: true } : undefined), [actionData, saved]);
  const busy = useNavigation().state !== "idle";
  const groupValues = actionData?.values?._action?.endsWith("-group") ? actionData.values : undefined;
  const skillValues = actionData?.values && ["add", "update"].includes(actionData.values._action) ? actionData.values : undefined;
  const errors = actionData && "errors" in actionData ? actionData.errors || {} : {};
  const groupError = groupValues ? errors : {};
  const skillError = skillValues ? errors : {};
  const groupValue = (key: keyof SkillGroup, fallback = "") => groupValues?.[key] ?? String(editingGroup?.[key] ?? fallback);
  const skillValue = (key: keyof Skill, fallback = "") => skillValues?.[key] ?? String(editing?.[key] ?? fallback);
  const categoryOptions = SKILL_CATEGORIES.map(({ value, description }) => [value, description]);
  if (editing?.category && !categoryOptions.some(([key]) => key === editing.category)) categoryOptions.push([editing.category, `기존 분류: ${editing.category}`]);
  const deleteForm = (id: number, group = false) => <Form method="post" onSubmit={event => { if (!confirm(group ? "그룹을 삭제하면 소속 기술은 미분류가 됩니다. 삭제하시겠습니까?" : "기술을 삭제하시겠습니까?")) event.preventDefault(); }}><input type="hidden" name="_action" value={group ? "delete-group" : "delete"} /><input type="hidden" name={group ? "groupId" : "skillId"} value={id} /><button type="submit" disabled={busy} className={buttonClass}>삭제</button></Form>;
  return <div className="space-y-8 p-4 sm:p-6"><h1 className="text-2xl font-bold text-foreground">기술 관리</h1><Feedback result={result} />
    <Section title="기술 그룹">
      <p className="text-sm text-secondary-foreground">핵심 실무 역량, 추가 경험 순으로 공개합니다. 그룹이 하나도 없으면 기존 분류 방식으로 모든 기술이 공개됩니다.</p>
      {groups.map(group => <article key={group.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3 text-foreground"><div className="min-w-0 wrap-anywhere"><h3 className="font-semibold">{group.label}</h3><p className="text-sm text-secondary-foreground">{group.tier === "core" ? "핵심 실무 역량" : "추가 경험"} · 순서 {group.order_index}</p><p className="text-sm">{group.description}</p></div><div className="flex gap-2"><Link to={`?group=${group.id}`} className={buttonClass}>수정</Link>{deleteForm(group.id, true)}</div></article>)}
      <Form key={`group-${editingGroup?.id || "new"}-${saved}`} method="post" className="space-y-4 rounded-lg border border-border p-4">
        <h3 className="font-semibold text-foreground">{editingGroup ? "그룹 수정" : "그룹 추가"}</h3>
        <input type="hidden" name="_action" value={editingGroup ? "update-group" : "add-group"} /><input type="hidden" name="groupId" value={editingGroup?.id || ""} />
        <Input name="label" label="그룹 이름 *" required defaultValue={groupValue("label")} error={groupError.label} />
        <Input name="group_key" label="그룹 키 *" required pattern="[a-z0-9]+([_\-][a-z0-9]+)*" defaultValue={groupValue("group_key")} error={groupError.group_key} hint="영문 소문자·숫자, 중간의 - 또는 _를 사용하세요." />
        <Select name="tier" label="구분" value={groupValue("tier", "core")} options={[["core", "핵심 실무 역량"], ["additional", "추가 경험"]]} error={groupError.tier} />
        <Field name="group-description" label="활용 경험 설명"><textarea id="group-description" name="description" rows={3} defaultValue={groupValue("description")} className={inputClass} /></Field>
        <Input id="group-order" name="order_index" label="그룹 표시 순서" type="number" step="1" required defaultValue={groupValue("order_index", "0")} error={groupError.order_index} />
        <div className="flex gap-2"><Submit>{editingGroup ? "그룹 수정 저장" : "그룹 추가"}</Submit>{editingGroup && <Link to="/admin/skills" className={buttonClass}>취소</Link>}</div>
      </Form>
    </Section>
    <Section title="기술 목록">
      {skills.map(skill => <article key={skill.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3 text-foreground"><div className="min-w-0 wrap-anywhere"><h3 className="font-semibold">{skill.name}</h3><p className="text-sm text-secondary-foreground">{groups.find(group => group.id === skill.group_id)?.label || "미분류(공개 안 함)"} · 순서 {skill.order_index}</p></div><div className="flex gap-2"><Link to={`?edit=${skill.id}`} className={buttonClass}>수정</Link>{deleteForm(skill.id)}</div></article>)}
      <Form key={`skill-${editing?.id || "new"}-${saved}`} method="post" className="space-y-4 rounded-lg border border-border p-4">
        <h3 className="font-semibold text-foreground">{editing ? "기술 수정" : "기술 추가"}</h3>
        <input type="hidden" name="_action" value={editing ? "update" : "add"} /><input type="hidden" name="skillId" value={editing?.id || ""} />
        <Input name="name" label="기술 이름 *" required defaultValue={skillValue("name")} error={skillError.name} />
        <Select name="group_id" label="기술 그룹" value={skillValue("group_id")} options={[["", "미분류(공개 안 함)"], ...groups.map(group => [String(group.id), group.label])]} error={skillError.group_id} />
        <Select name="category" label="기존 분류 (호환용)" value={skillValue("category", "frontend")} options={categoryOptions} error={skillError.category} />
        <Input name="icon_name" label="아이콘 이름" defaultValue={skillValue("icon_name")} hint="Simple Icons의 아이콘 이름을 입력하세요. 비워두면 기술 이름만 표시합니다." />
        <Select name="proficiency" label="숙련도 (호환용)" value={skillValue("proficiency", "2")} options={[["1", "초급"], ["2", "중급"], ["3", "고급"], ["4", "전문가"]]} error={skillError.proficiency} hint="숙련도는 공개 페이지에 표시하지 않습니다." />
        <Input id="skill-order" name="order_index" label="기술 표시 순서" type="number" step="1" required defaultValue={skillValue("order_index", "0")} error={skillError.order_index} />
        <div className="flex gap-2"><Submit>{editing ? "수정 저장" : "기술 추가"}</Submit>{editing && <Link to="/admin/skills" className={buttonClass}>취소</Link>}</div>
      </Form>
    </Section>
  </div>;
}
