import { useMemo, useState, type ReactNode } from "react";
import Toast, { type Notice } from "~/components/admin/Toast";
import { db } from "~/lib/db.server";
import { getProfileImageVersion, removeProfileImage, saveProfileImage } from "~/lib/profile-image.server";
import { ActionFunctionArgs, LoaderFunctionArgs, Form, Link, useActionData, useLoaderData, useNavigation } from "react-router";
import type { PersonalInfo } from "~/types/personal_info";

import { requireAdmin } from "~/utils/auth";
import { readForm, splitEntries, SECTION_FIELDS, validatePersonalInfo, type FormValues } from "~/lib/portfolio/admin";
import { parseHeroKeywords } from "~/lib/portfolio/parsers";
import { safeHttpUrl } from "~/lib/portfolio/project";

const INFO_FIELDS = ["name", "title", "hero_title", "bio", "email", "github", "velog", "location", "hero_keywords", ...SECTION_FIELDS.flatMap(([key]) => [`section_${key}_title`, `section_${key}_subtitle`])];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await requireAdmin(request);
  const rows = db.prepare("SELECT * FROM personal_info").all() as PersonalInfo[];
  const personalInfo = Object.fromEntries(rows.map((row) => [row.key, row.value])) as Record<string, string>;
  return { personalInfo, profileImageVersion: getProfileImageVersion() };
};

type ActionData = {
  success?: boolean;
  error?: string;
  values?: FormValues;
  errors?: FormValues;
  action?: "save-info" | "upload-image" | "remove-image";
};

const upsertInfo = db.transaction((formData: FormData) => {
  const statement = db.prepare(`
    INSERT INTO personal_info (key, value, created_at, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `);
  for (const field of INFO_FIELDS) {
    if (formData.has(field)) statement.run(field, field === "hero_keywords" ? JSON.stringify(splitEntries(String(formData.get(field) || ""), true)) : String(formData.get(field) || "").replace(/\r\n?/g, "\n"));
  }
});

export const action = async ({ request }: ActionFunctionArgs): Promise<ActionData> => {
  await requireAdmin(request);
  const formData = await request.formData();
  const values = readForm(formData);
  const action = formData.get("_action");

  try {
    if (action === "save-info") {
      const errors = validatePersonalInfo(values);
      if (Object.keys(errors).length) return { error: Object.values(errors).join(" "), errors, values };
      upsertInfo(formData);
      return { success: true, action };
    }
    if (action === "upload-image") {
      const file = formData.get("image");
      if (!(file instanceof File)) return { error: "이미지 파일을 선택하세요." };
      const error = await saveProfileImage(file);
      return error ? { error } : { success: true, action };
    }
    if (action === "remove-image") {
      removeProfileImage();
      return { success: true, action };
    }
    return { error: "올바르지 않은 요청입니다." };
  } catch {
    return { error: "개인정보 업데이트 중 오류가 발생했습니다.", values };
  }
};

const SUCCESS_MESSAGES = {
  "save-info": "개인정보가 성공적으로 업데이트되었습니다!",
  "upload-image": "프로필 이미지가 변경되었습니다.",
  "remove-image": "프로필 이미지가 삭제되었습니다.",
};

const inputClass =
  "p-4 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-xs bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-blue-500 focus:border-blue-500";
const labelClass = "block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-white dark:bg-gray-800 rounded-lg shadow-xs border border-gray-200 dark:border-gray-700 p-6 space-y-6">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{title}</h2>
      {children}
    </section>
  );
}

function Field({ id, label, children, hint, error }: { id: string; label: string; children: ReactNode; hint?: ReactNode; error?: string }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {error && <p id={`${id}-error`} className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
      {hint && <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{hint}</p>}
    </div>
  );
}

function CurrentLink({ href, value }: { href?: string; value?: string }) {
  if (!value) return <>현재: 설정 안 됨</>;
  const external = !href?.startsWith("mailto:");
  if (external && !safeHttpUrl(href)) return <>현재: {value}</>;
  return (
    <>
      현재:{" "}
      <a
        href={href}
        className="text-blue-600 dark:text-blue-400 underline break-all"
        {...(external && { target: "_blank", rel: "noopener noreferrer" })}
      >
        {value}
      </a>
    </>
  );
}

export default function PersonalInfoPage() {
  const { personalInfo: loadedInfo, profileImageVersion } = useLoaderData<typeof loader>();
  const actionData = useActionData<ActionData>();
  const personalInfo = actionData?.values ? { ...loadedInfo, ...actionData.values } : loadedInfo;
  const busy = useNavigation().state !== "idle";
  const [hero, setHero] = useState(personalInfo.hero_title || "");
  const notice = useMemo<Notice | null>(() => {
    if (actionData?.success && actionData.action) return { tone: "success", message: SUCCESS_MESSAGES[actionData.action] };
    if (actionData?.error) return { tone: "error", message: actionData.error };
    return null;
  }, [actionData]);

  const name = personalInfo.name || "";
  const defaultHeroTitle = `안녕하세요, ${name || "이름"}입니다`;

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2 dark:text-white">개인정보 관리</h1>
          <p className="text-gray-600 dark:text-gray-400">포트폴리오 개인정보를 관리하세요</p>
        </div>
        <Link
          to="/admin"
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
        >
          대시보드로 이동
        </Link>
      </div>

      <Toast notice={notice} />

      <div className="space-y-8">
        <Section title="프로필 이미지">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {profileImageVersion ? (
              <img
                src={`/profile-image?v=${profileImageVersion}`}
                alt="현재 프로필 이미지"
                className="w-24 h-24 rounded-full object-cover shadow-lg shrink-0"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-linear-to-br from-blue-400 to-purple-500 dark:from-blue-500 dark:to-purple-600 flex items-center justify-center shadow-lg shrink-0">
                <span className="text-3xl font-bold text-white">{name.charAt(0)}</span>
              </div>
            )}
            <div className="flex-1 space-y-3">
              <Form key={profileImageVersion ?? "none"} method="post" encType="multipart/form-data" className="space-y-3">
                <input type="hidden" name="_action" value="upload-image" />
                <Field id="image" label="이미지 파일" hint="PNG, JPEG, WebP, GIF · 5MB 이하">
                  <input
                    type="file"
                    id="image"
                    name="image"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    required
                    className="block w-full text-sm text-gray-700 dark:text-gray-300 file:mr-4 file:rounded-md file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-white hover:file:bg-blue-700"
                  />
                </Field>
                <button
                  type="submit" disabled={busy}
                  className="inline-flex items-center px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                >
                  이미지 업로드
                </button>
              </Form>
              {profileImageVersion && (
                <Form method="post">
                  <input type="hidden" name="_action" value="remove-image" />
                  <button
                    type="submit" disabled={busy}
                    className="text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                    onClick={(e) => {
                      if (!confirm("프로필 이미지를 삭제하시겠습니까?")) e.preventDefault();
                    }}
                  >
                    이미지 삭제
                  </button>
                </Form>
              )}
            </div>
          </div>
        </Section>

        <Form method="post" className="space-y-8">
          <input type="hidden" name="_action" value="save-info" />

          <Section title="소개 문구">
            <Field
              id="hero_title"
              label="Hero 제목"
              hint="줄바꿈으로 두 줄 제목을 구성하세요. 모바일에서는 자연스럽게 더 줄바꿈됩니다."
            >
              <textarea
                rows={2}
                id="hero_title"
                name="hero_title"
                value={hero}
                onChange={event => setHero(event.target.value)}
                className={inputClass}
                placeholder={defaultHeroTitle}
              />
            </Field>
            <div className="rounded-lg border border-border bg-surface-subtle p-4 text-center text-foreground"><p className="mb-2 text-sm text-secondary-foreground">Hero 미리보기</p><p className="whitespace-pre-line wrap-anywhere text-2xl font-bold">{hero || defaultHeroTitle}</p></div>
            <Field id="hero_keywords" label="핵심 키워드" hint="한 줄에 하나씩 입력하세요."><textarea id="hero_keywords" name="hero_keywords" rows={3} defaultValue={actionData?.values?.hero_keywords ?? parseHeroKeywords(loadedInfo.hero_keywords).join("\n")} className={inputClass} /></Field>
            <Field id="bio" label="소개">
              <textarea
                id="bio"
                name="bio"
                rows={4}
                defaultValue={personalInfo.bio || ""}
                className={`${inputClass} field-sizing-content min-h-32 resize-y`}
                placeholder="사용자 경험을 중시하는 Frontend Developer입니다..."
              />
            </Field>
          </Section>

          <Section title="기본 정보">
            <Field error={actionData?.errors?.name} id="name" label="이름 *">
              <input type="text" id="name" name="name" aria-invalid={!!actionData?.errors?.name} aria-describedby={actionData?.errors?.name ? "name-error" : undefined} defaultValue={name} className={inputClass} placeholder="이름" required />
            </Field>
            <Field id="title" label="직무">
              <input
                type="text"
                id="title"
                name="title"
                defaultValue={personalInfo.title || ""}
                className={inputClass}
                placeholder="직무를 입력하세요"
              />
            </Field>
            <Field id="location" label="위치">
              <input
                type="text"
                id="location"
                name="location"
                defaultValue={personalInfo.location || ""}
                className={inputClass}
                placeholder="Seoul, South Korea"
              />
            </Field>
          </Section>

          <Section title="섹션 제목·소개">
            {SECTION_FIELDS.map(([key, label]) => <div key={key} className="space-y-4">
              <Field id={`section_${key}_title`} label={`${label} 섹션 제목`}><input id={`section_${key}_title`} name={`section_${key}_title`} defaultValue={personalInfo[`section_${key}_title`] || ""} className={inputClass} /></Field>
              <Field id={`section_${key}_subtitle`} label={`${label} 섹션 소개`}><textarea id={`section_${key}_subtitle`} name={`section_${key}_subtitle`} defaultValue={personalInfo[`section_${key}_subtitle`] || ""} className={inputClass} /></Field>
            </div>)}
          </Section>
          <Section title="연락처·링크">
            <Field error={actionData?.errors?.email} id="email" label="이메일" hint={<CurrentLink href={`mailto:${personalInfo.email}`} value={personalInfo.email} />}>
              <input
                type="email"
                id="email"
                name="email" aria-invalid={!!actionData?.errors?.email} aria-describedby={actionData?.errors?.email ? "email-error" : undefined}
                defaultValue={personalInfo.email || ""}
                className={inputClass}
                placeholder="your-email@example.com"
              />
            </Field>
            <Field error={actionData?.errors?.github} id="github" label="GitHub URL" hint={<CurrentLink href={personalInfo.github} value={personalInfo.github} />}>
              <input
                type="url"
                pattern="[hH][tT][tT][pP][sS]?://.+"
                id="github"
                name="github" aria-invalid={!!actionData?.errors?.github} aria-describedby={actionData?.errors?.github ? "github-error" : undefined}
                defaultValue={personalInfo.github || ""}
                className={inputClass}
                placeholder="https://github.com/username"
              />
            </Field>
            <Field error={actionData?.errors?.velog} id="velog" label="Velog URL" hint={<CurrentLink href={personalInfo.velog} value={personalInfo.velog} />}>
              <input
                type="url"
                pattern="[hH][tT][tT][pP][sS]?://.+"
                id="velog"
                name="velog" aria-invalid={!!actionData?.errors?.velog} aria-describedby={actionData?.errors?.velog ? "velog-error" : undefined}
                defaultValue={personalInfo.velog || ""}
                className={inputClass}
                placeholder="https://velog.io/@username"
              />
            </Field>
          </Section>

          <div className="flex justify-end">
            <button
              type="submit" disabled={busy}
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              개인정보 수정하기
            </button>
          </div>
        </Form>
      </div>
    </div>
  );
}
