import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useActionData } from "react-router";
import ProjectForm from "~/components/projects/ProjectForm";
import { requireAdmin } from "~/utils/auth";
import { saveProject } from "~/lib/admin-project.server";

export const loader = async ({ request }: LoaderFunctionArgs) => { await requireAdmin(request); return null; };
export const action = async ({ request }: ActionFunctionArgs) => { await requireAdmin(request); return saveProject(request); };
export default function NewProject() {
  const result = useActionData<typeof action>();
  return <div className="mx-auto max-w-4xl p-4 sm:p-6"><h1 className="mb-6 text-2xl font-bold text-foreground">새 프로젝트 추가</h1><ProjectForm actionData={result} /></div>;
}
