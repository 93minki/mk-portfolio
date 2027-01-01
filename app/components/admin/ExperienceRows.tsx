import { useState } from "react";
import { moveRow, splitEntries, structuredInput } from "~/lib/portfolio/admin";
import { parseAchievements, parseWorkGroups } from "~/lib/portfolio/parsers";
import { Field, Input, Select, buttonClass, inputClass, dangerButtonClass, addButtonClass } from "./FormFields";

type EditorRow = { label: string; value: string; evidence: string; project_key?: string } | { title: string; items: string; project_key: string; blog_url: string; github_url: string };
export type RelatedProject = { content_key: string; title: string };
export default function ExperienceRows({ kind, initial, projects = [], error }: { kind: "achievements" | "work_groups"; initial: string; projects?: RelatedProject[]; error?: string }) {
  const [raw, setRaw] = useState(initial);
  const [rows, setRows] = useState<EditorRow[]>(() => kind === "achievements" ? parseAchievements(initial).map(row => ({ ...row })) : parseWorkGroups(initial).map(row => ({ title: row.title, items: row.items.join("\n"), project_key: row.project_key || "", blog_url: row.blog_url || "", github_url: row.github_url || "" })));
  const [invalid] = useState(() => { try { structuredInput(kind, initial); return false; } catch { return true; } });
  // Corrupt legacy JSON remains editable, and cannot be silently overwritten by [].
  if (invalid) return <Field name={kind} label="구조화 데이터 JSON (형식을 수정해 저장하세요)" error={error}><textarea id={kind} name={kind} value={raw} onChange={event => setRaw(event.target.value)} className={inputClass} rows={10} aria-invalid={!!error} aria-describedby={error ? `${kind}-error` : undefined} /></Field>;
  const serialized = rows.map(row => "items" in row ? { title: row.title, items: splitEntries(row.items, true), ...(row.project_key ? { project_key: row.project_key } : {}), ...(row.blog_url.trim() ? { blog_url: row.blog_url.trim() } : {}), ...(row.github_url.trim() ? { github_url: row.github_url.trim() } : {}) } : { label: row.label, value: row.value, evidence: row.evidence, ...(row.project_key ? { project_key: row.project_key } : {}) });
  const update = (index: number, field: string, value: string) => setRows(rows.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row));
  const label = kind === "achievements" ? "성과" : "업무 그룹";
  return <div className="space-y-4">
    <input type="hidden" name={kind} value={JSON.stringify(serialized)} />
    {error && <p id={`${kind}-error`} role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    {rows.map((row, index) => <fieldset key={index} className="min-w-0 space-y-3 rounded-lg border border-border p-3">
      <legend className="px-1 text-foreground">{label} {index + 1}</legend>
      {"label" in row ? <>
        <Input name={`${kind}-${index}-label`} label="항목 *" required value={row.label} onChange={event => update(index, "label", event.target.value)} />
        <Input name={`${kind}-${index}-value`} label="값 *" required value={row.value} onChange={event => update(index, "value", event.target.value)} />
        <Input name={`${kind}-${index}-evidence`} label="근거 *" required value={row.evidence} onChange={event => update(index, "evidence", event.target.value)} hint="성과 수치를 입력하면 근거도 반드시 입력해야 합니다." />
        <Select name={`${kind}-${index}-project`} label="연결할 프로젝트" value={row.project_key || ""} onChange={value => update(index, "project_key", value)} options={[["", "연결 안 함"], ...projects.map(project => [project.content_key, `${project.title} (${project.content_key})`])]} hint="선택하면 해당 프로젝트 상세의 결과 섹션에 이 성과가 표시됩니다." />
      </> : <>
        <Input name={`${kind}-${index}-title`} label="업무 그룹 제목 *" required value={row.title} onChange={event => update(index, "title", event.target.value)} />
        <Field name={`${kind}-${index}-items`} label="업무 항목 *" hint="한 줄에 하나씩 입력하세요. 줄을 이동해 순서를 바꿀 수 있습니다."><textarea id={`${kind}-${index}-items`} rows={5} required value={row.items} onChange={event => update(index, "items", event.target.value)} className={inputClass} /></Field>
        <Select name={`${kind}-${index}-project`} label="관련 프로젝트" value={row.project_key} onChange={value => update(index, "project_key", value)} options={[["", "없음"], ...projects.map(project => [project.content_key, `${project.title} (${project.content_key})`])]} />
        <Input name={`${kind}-${index}-blog`} label="블로그 링크" type="url" placeholder="https://velog.io/@..." value={row.blog_url} onChange={event => update(index, "blog_url", event.target.value)} hint="정리한 블로그 글이 있으면 주소를 직접 입력하세요. 비워 두면 표시하지 않습니다." />
        <Input name={`${kind}-${index}-github`} label="GitHub 링크" type="url" placeholder="https://github.com/..." value={row.github_url} onChange={event => update(index, "github_url", event.target.value)} hint="저장소나 문서 주소를 입력하세요. 비워 두면 표시하지 않습니다." />
      </>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} disabled={index === 0} aria-label={`${label} ${index + 1} 위로`} onClick={() => setRows(moveRow(rows, index, -1))}>위로</button>
        <button type="button" className={buttonClass} disabled={index === rows.length - 1} aria-label={`${label} ${index + 1} 아래로`} onClick={() => setRows(moveRow(rows, index, 1))}>아래로</button>
        <button type="button" className={dangerButtonClass} aria-label={`${label} ${index + 1} 삭제`} onClick={() => setRows(rows.filter((_, rowIndex) => rowIndex !== index))}>삭제</button>
      </div>
    </fieldset>)}
    <button type="button" className={addButtonClass} onClick={() => setRows([...rows, kind === "achievements" ? { label: "", value: "", evidence: "" } : { title: "", items: "", project_key: "", blog_url: "", github_url: "" }])}>{label} 추가</button>
  </div>;
}
