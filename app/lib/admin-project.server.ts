import { redirect } from "react-router";
import { db } from "~/lib/db.server";
import { readForm, validateProject, projectBindings, PROJECT_COLUMNS } from "~/lib/portfolio/admin";
import type { Project } from "~/types/project";

export async function saveProject(request: Request, project?: Project) {
  const values = readForm(await request.formData());
  const errors = validateProject(values, project?.category);
  if (Object.keys(errors).length) return { errors, values };
  try {
    const bindings = projectBindings(values);
    if (project) {
      const result = db.prepare(`UPDATE projects SET ${PROJECT_COLUMNS.map(key => `${key} = @${key}`).join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = @id`).run({ ...bindings, id: project.id });
      if (!result.changes) return { error: "프로젝트를 찾을 수 없습니다.", values };
    } else {
      db.prepare(`INSERT INTO projects (${PROJECT_COLUMNS.join(", ")}) VALUES (${PROJECT_COLUMNS.map(key => `@${key}`).join(", ")})`).run(bindings);
    }
    return redirect("/admin/projects?saved=1");
  } catch { return { error: "프로젝트 저장 중 오류가 발생했습니다. 입력 내용을 확인하고 다시 시도하세요.", values }; }
}
