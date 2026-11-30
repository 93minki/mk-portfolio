import type { Route } from "./+types/admin.projects._index";
import { useMemo } from "react";
import { db } from "~/lib/db.server";
import { Link, useFetcher, useSearchParams } from "react-router";
import type { Project } from "~/types/project";
import { requireAdmin } from "~/utils/auth";
import { orderError } from "~/lib/portfolio/admin";
import { getDisplayGroupLabel, getProjectStatusLabel, getProjectCategoryLabel } from "~/lib/portfolio/project";
import { Feedback, buttonClass, inputClass, addButtonClass, primaryButtonClass, editButtonClass, dangerButtonClass } from "~/components/admin/FormFields";

export const loader = async ({ request }: Route.LoaderArgs) => {
  await requireAdmin(request);
  return { projects: db.prepare("SELECT * FROM projects ORDER BY order_index, id").all() as Project[] };
};
export const action = async ({ request }: Route.ActionArgs) => {
  await requireAdmin(request);
  const form = await request.formData();
  const id = form.get("projectId")?.toString() || "";
  const action = form.get("_action");
  if (!/^\d+$/.test(id)) return { error: "프로젝트 ID를 확인하세요." };
  try {
    if (!db.prepare("SELECT id FROM projects WHERE id = ?").get(id)) return { error: "프로젝트를 찾을 수 없습니다." };
    if (action === "delete") db.prepare("DELETE FROM projects WHERE id = ?").run(id);
    else if (action === "toggle-featured") db.prepare("UPDATE projects SET featured = CASE WHEN featured = 1 THEN 0 ELSE 1 END, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);
    else if (action === "order") {
      const order = form.get("order_index")?.toString();
      const error = orderError(order); if (error) return { error };
      db.prepare("UPDATE projects SET order_index = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(Number(order), id);
    } else return { error: "올바르지 않은 요청입니다." };
    return { success: true };
  } catch { return { error: "프로젝트 처리 중 오류가 발생했습니다." }; }
};
export default function AdminProjects({ loaderData }: Route.ComponentProps) {
  const { projects } = loaderData;
  const fetcher = useFetcher<typeof action>();
  const [params] = useSearchParams();
  const saved = params.get("saved") === "1";
  const result = useMemo(() => fetcher.data || (saved ? { success: true } : undefined), [fetcher.data, saved]);
  const busy = fetcher.state !== "idle";
  return <div className="min-w-0 p-4 sm:p-6">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h1 className="text-2xl font-bold text-foreground">프로젝트 관리</h1><Link to="/admin/projects/new" className={addButtonClass}>새 프로젝트 추가</Link></div>
    <Feedback result={result} />
    <div className="space-y-4">{projects.map(project => <article key={project.id} className="min-w-0 rounded-lg border border-border bg-surface-subtle p-4">
      <div className="flex min-w-0 flex-col gap-4 xl:flex-row xl:justify-between">
        <div className="min-w-0 flex-1 wrap-anywhere">
          <div className="mb-2 flex flex-wrap gap-2 text-sm text-secondary-foreground"><span>{getProjectCategoryLabel(project.category)}</span><span>{project.display_group === "hidden" ? "숨김" : getDisplayGroupLabel(project.display_group)}</span><span>{getProjectStatusLabel(project)}</span>{!!project.featured && <span>대표 프로젝트</span>}</div>
          <h2 className="text-lg font-semibold text-foreground">{project.title}</h2><p className="mt-2 text-sm text-muted-foreground">{project.description}</p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2 xl:max-w-64">
          <fetcher.Form method="post" className="flex w-full min-w-0 flex-wrap items-end gap-2">
            <input type="hidden" name="_action" value="order" /><input type="hidden" name="projectId" value={project.id} />
            <div className="w-24"><label htmlFor={`order-${project.id}`} className="text-sm text-foreground">표시 순서</label><input id={`order-${project.id}`} aria-label={`${project.title} 표시 순서`} name="order_index" type="number" step="1" required defaultValue={project.order_index} className={inputClass} /></div>
            <button type="submit" disabled={busy} className={primaryButtonClass}>순서 저장</button>
          </fetcher.Form>
          <fetcher.Form method="post"><input type="hidden" name="_action" value="toggle-featured" /><input type="hidden" name="projectId" value={project.id} /><button type="submit" disabled={busy} aria-pressed={!!project.featured} className={buttonClass}>{project.featured ? "대표 해제" : "대표 지정"}</button></fetcher.Form>
          <Link to={`/admin/projects/${project.id}/edit`} className={editButtonClass}>편집</Link>
          <fetcher.Form method="post" onSubmit={event => { if (!confirm("프로젝트를 삭제하시겠습니까?")) event.preventDefault(); }}><input type="hidden" name="_action" value="delete" /><input type="hidden" name="projectId" value={project.id} /><button type="submit" disabled={busy} className={dangerButtonClass}>삭제</button></fetcher.Form>
        </div>
      </div>
    </article>)}{!projects.length && <p className="text-muted-foreground">등록된 프로젝트가 없습니다.</p>}</div>
  </div>;
}
