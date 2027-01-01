import { useState } from "react";
import { Form, Link } from "react-router";
import type { Project } from "~/types/project";
import { PROJECT_CATEGORIES } from "~/utils/categories";
import { parseImages, parseStringArray, parseDiagrams } from "~/lib/portfolio/parsers";
import { DISPLAY_OPTIONS, DEVELOPMENT_OPTIONS, DEPLOYMENT_OPTIONS, structuredInput, type FormResult } from "~/lib/portfolio/admin";
import { Field, Input, Select, Section, Submit, Feedback, inputClass, buttonClass } from "~/components/admin/FormFields";
import ProjectArticle from "~/components/project/ProjectArticle";
import TechnicalDiagram from "~/components/project/TechnicalDiagram";
import "~/components/project/project.css";

export default function ProjectForm({ project, actionData }: { project?: Project; actionData?: FormResult }) {
  const value = (key: keyof Project, fallback = "") => actionData?.values?.[key] ?? String(project?.[key] ?? fallback);
  const [body, setBody] = useState(value("long_description"));
  const [format, setFormat] = useState(value("description_format", "plain"));
  const [diagrams, setDiagrams] = useState(value("diagrams", "[]"));
  const [preview, setPreview] = useState(false);
  const errors = actionData?.errors || {};
  let diagramError = "";
  try { structuredInput("diagrams", diagrams); } catch (error) { diagramError = (error as Error).message; }
  const input = (key: keyof Project, label: string, props = {}) => <Input name={key} label={label} defaultValue={value(key)} error={errors[key]} {...props} />;
  const text = (key: keyof Project, label: string, rows = 3, initial?: string, hint?: string) => <Field name={key} label={label} error={errors[key]} hint={hint}><textarea id={key} name={key} rows={rows} className={inputClass} defaultValue={actionData?.values?.[key] ?? initial ?? value(key)} required={key === "description" || key === "tech_stack"} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `${key}-error` : hint ? `${key}-hint` : undefined} /></Field>;
  const categoryOptions = PROJECT_CATEGORIES.map(({ value, label }) => [value, label]);
  if (project?.category && !categoryOptions.some(([key]) => key === project.category)) categoryOptions.push([project.category, `기존 분류: ${project.category}`]);
  return <Form method="post" className="min-w-0 space-y-8">
    <Feedback result={actionData} />
    <Section title="기본 정보">
      {input("title", "프로젝트 제목 *", { required: true })}
      {input("subtitle", "부제")}
      <Select name="category" label="분류" value={value("category", "personal")} options={categoryOptions} error={errors.category} />
      {input("order_index", "정렬 순서 (낮을수록 먼저)", { type: "number", step: 1, required: true, defaultValue: value("order_index", "0") })}
      <label className="flex items-center gap-2 text-foreground"><input name="featured" type="checkbox" defaultChecked={actionData?.values ? actionData.values.featured === "on" : !!project?.featured} />대표 프로젝트 (기존 Featured)</label>
    </Section>
    <Section title="공개 설정">
      <Select name="display_group" label="공개 그룹" value={value("display_group", "hidden")} options={DISPLAY_OPTIONS} error={errors.display_group} />
      <p className="text-sm text-secondary-foreground">숨김은 공개 목록에서 제외되며 상세 주소도 404를 반환합니다. 대표 여부와 공개 여부는 별도 설정입니다. 회사 비공개 화면·자료·내부 주소·소스 코드를 게시하지 마세요.</p>
    </Section>
    <Section title="상태">
      <Select name="development_status" label="개발 상태" value={value("development_status", "unknown")} options={DEVELOPMENT_OPTIONS} error={errors.development_status} />
      <Select name="deployment_status" label="배포·운영 상태" value={value("deployment_status", "unknown")} options={DEPLOYMENT_OPTIONS} error={errors.deployment_status} />
      {input("status_label", "상태 문구 직접 지정", { hint: "비워두면 개발·배포 상태에 맞는 문구를 표시합니다." })}
      <Select name="status" label="기존 진행 상태 (호환용)" value={value("status", "completed")} options={[["completed", "완료"], ["in_progress", "진행 중"], ["archived", "보관"]]} error={errors.status} />
    </Section>
    <Section title="기간">
      <div className="grid gap-4 sm:grid-cols-2">{input("started_at", "시작일", { pattern: "[0-9]{4}-[0-9]{2}(-[0-9]{2})?", hint: "YYYY-MM 또는 YYYY-MM-DD" })}{input("ended_at", "종료일", { pattern: "[0-9]{4}-[0-9]{2}(-[0-9]{2})?", hint: "확인된 날짜만 입력하세요." })}</div>
      {input("period_label", "기간 문구 직접 지정", { hint: "시작·종료일 대신 표시할 문구입니다. 비워두면 입력한 날짜를 표시합니다." })}
    </Section>
    <Section title="역할">{text("role", "담당 역할")}</Section>
    <Section title="카드 소개">{text("description", "카드 소개 *")}</Section>
    <Section title="상세 본문">
      <Select name="description_format" label="본문 형식" value={format} onChange={setFormat} options={[["plain", "일반 텍스트"], ["markdown", "Markdown"]]} error={errors.description_format} />
      <div role="tablist" tabIndex={-1} aria-label="상세 본문 보기" className="flex gap-2" onKeyDown={event => { if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) { event.preventDefault(); const next = event.key === "Home" ? false : event.key === "End" ? true : !preview; setPreview(next); document.getElementById(next ? "preview-tab" : "edit-tab")?.focus(); } }}>
        <button type="button" role="tab" id="edit-tab" aria-controls="edit-panel" aria-selected={!preview} tabIndex={preview ? -1 : 0} className={buttonClass} onClick={() => setPreview(false)}>편집</button>
        <button type="button" role="tab" id="preview-tab" aria-controls="preview-panel" aria-selected={preview} tabIndex={preview ? 0 : -1} className={buttonClass} onClick={() => setPreview(true)}>미리보기</button>
      </div>
      <div role="tabpanel" id="edit-panel" aria-labelledby="edit-tab" hidden={preview}><Field name="long_description" label="상세 내용"><textarea id="long_description" name="long_description" rows={18} value={body} onChange={event => setBody(event.target.value)} className={inputClass} /></Field></div>
      <div role="tabpanel" id="preview-panel" aria-labelledby="preview-tab" hidden={!preview} className="min-w-0 rounded-lg border border-border p-4"><ProjectArticle body={body} format={format} diagrams={[]} /></div>
    </Section>
    <Section title="기술 스택">{text("tech_stack", "기술 스택 *", 3, parseStringArray(project?.tech_stack).join(", "), "쉼표 또는 줄바꿈으로 구분하세요.")}</Section>
    <Section title="개발 도구">{text("dev_tools", "개발 도구", 3, parseStringArray(project?.dev_tools).join(", "), "실행 기술과 구분해서 입력하세요. 쉼표 또는 줄바꿈으로 구분합니다.")}</Section>
    <Section title="링크">
      {input("github_url", "GitHub URL", { type: "url", pattern: "[hH][tT][tT][pP][sS]?://.+" })}
      {input("demo_url", "공개 서비스 URL", { type: "url", pattern: "[hH][tT][tT][pP][sS]?://.+", hint: "http(s)만 허용합니다. 미배포·배포 중단·PoC 상태에서는 서비스 링크가 공개되지 않습니다." })}
      {input("demo_label", "서비스 링크 문구")}
    </Section>
    <Section title="이미지">{text("image_url", "이미지 주소", 6, parseImages(project?.image_url).map(image => image.alt ? `${image.src} | ${image.alt}` : image.src).join("\n"), "한 줄에 하나씩 입력하세요. 설명을 붙이려면 '주소 | 설명' 형식으로 씁니다. 줄 순서가 이미지 순서입니다.")}</Section>
    <Section title="개념도">
      <Field name="diagrams" label="개념도 JSON" error={errors.diagrams || diagramError} hint={'배열 []은 표시 안 함. flow: steps, compare: columns (2개 이상), layers: layers. 각 단계는 label과 선택 detail, 모든 개념도는 title·caption이 필수입니다. section은 본문의 제목입니다.'}>
        <textarea id="diagrams" name="diagrams" rows={12} value={diagrams} onChange={event => setDiagrams(event.target.value)} className={`${inputClass} font-mono text-sm`} aria-invalid={!!(errors.diagrams || diagramError)} aria-describedby="diagrams-hint diagrams-error" />
      </Field>
      {!diagramError && parseDiagrams(diagrams).map((diagram, index) => <TechnicalDiagram key={index} diagram={diagram} />)}
    </Section>
    <div className="flex flex-wrap gap-3"><Submit>{project ? "수정 저장" : "프로젝트 생성"}</Submit><Link to="/admin/projects" className={buttonClass}>취소</Link>{project && project.display_group !== "hidden" && <Link to={`/projects/${project.id}`} className={buttonClass} target="_blank" rel="noreferrer">저장된 공개 페이지 보기</Link>}</div>
  </Form>;
}
