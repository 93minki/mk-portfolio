import { useMemo, type ReactNode, type InputHTMLAttributes } from "react";
import { useNavigation } from "react-router";
import Toast, { type Notice } from "./Toast";
import type { FormResult } from "~/lib/portfolio/admin";

export const inputClass = "block w-full min-w-0 rounded-md border border-border bg-surface px-3 py-2 text-foreground focus:outline-2 focus:outline-focus-ring";
const buttonBase = "inline-flex min-h-11 items-center justify-center rounded-md border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-50";
// Neutral: move, cancel, view. Tinted variants mark what an action does without loud colors.
export const buttonClass = `${buttonBase} border-border text-foreground hover:bg-surface-hover`;
export const editButtonClass = `${buttonBase} border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/60`;
export const addButtonClass = `${buttonBase} border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60`;
export const dangerButtonClass = `${buttonBase} border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-900/60`;
export const primaryButtonClass = `${buttonBase} border-transparent bg-primary text-primary-foreground hover:bg-primary/90`;
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return <fieldset className="min-w-0 space-y-4 border-t border-border pt-4"><legend className="pr-3 text-lg font-semibold text-foreground">{title}</legend>{children}</fieldset>;
}
export function Field({ name, label, error, hint, children }: { name: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return <div className="min-w-0"><label htmlFor={name} className="mb-2 block text-sm font-medium text-foreground">{label}</label>{children}{hint && <p id={`${name}-hint`} className="mt-1 text-sm text-secondary-foreground">{hint}</p>}{error && <p id={`${name}-error`} className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}</div>;
}
export function Input({ name, id = name, label, error, hint, ...props }: InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; error?: string; hint?: string }) {
  return <Field name={id} label={label} error={error} hint={hint}><input {...props} id={id} name={name} className={inputClass} aria-invalid={!!error} aria-describedby={[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined} /></Field>;
}
export function Select({ name, label, options, value, error, hint, onChange }: { name: string; label: string; options: string[][]; value: string; error?: string; hint?: string; onChange?: (value: string) => void }) {
  return <Field name={name} label={label} error={error} hint={hint}><select id={name} name={name} className={`${inputClass} min-h-11`} {...(onChange ? { value, onChange: (event: React.ChangeEvent<HTMLSelectElement>) => onChange(event.target.value) } : { defaultValue: value })} aria-invalid={!!error} aria-describedby={[hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ") || undefined}>
    {!options.some(option => option[0] === value) && <option value={value}>현재 값 (수정 필요): {value}</option>}
    {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
  </select></Field>;
}
export function Submit({ children }: { children: ReactNode }) {
  const busy = useNavigation().state !== "idle";
  return <button type="submit" disabled={busy} className={primaryButtonClass}>{busy ? "저장 중…" : children}</button>;
}
export function Feedback({ result, success = "저장되었습니다." }: { result?: FormResult; success?: string }) {
  const notice = useMemo<Notice | null>(() => result?.success ? { tone: "success", message: success } : result?.error || result?.errors ? { tone: "error", message: result.error || Object.values(result.errors || {}).join(" ") } : null, [result, success]);
  return <Toast notice={notice} />;
}
