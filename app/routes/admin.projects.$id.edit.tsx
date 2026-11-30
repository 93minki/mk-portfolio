import { useActionData, useLoaderData, type ActionFunctionArgs, type LoaderFunctionArgs } from "react-router";
import ProjectForm from "~/components/projects/ProjectForm";
import { requireAdmin } from "~/utils/auth";
import { saveProject } from "~/lib/admin-project.server";
import { db } from "~/lib/db.server";
import type { Project } from "~/types/project";

function findProject(id?: string) {
  const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(id ?? null) as Project | undefined;
  if (!project) throw new Response("프로젝트를 찾을 수 없습니다.", { status: 404 });
  return project;
}
export const loader = async ({ request, params }: LoaderFunctionArgs) => { await requireAdmin(request); return { project: findProject(params.id) }; };
export const action = async ({ request, params }: ActionFunctionArgs) => { await requireAdmin(request); return saveProject(request, findProject(params.id)); };
export default function EditProject() {
  const { project } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  return <div className="mx-auto max-w-4xl p-4 sm:p-6"><h1 className="mb-6 text-2xl font-bold text-foreground">프로젝트 수정</h1><ProjectForm key={project.id} project={project} actionData={result} /></div>;
}
