import { test } from "node:test";
import assert from "node:assert/strict";
import { readForm, splitEntries, moveRow, structuredInput, orderError, validateProject, projectBindings, validateExperience, validateSkill, validateSkillGroup, validatePersonalInfo } from "./admin.ts";

const project = () => ({ title: "테스트", description: "카드", long_description: "## 본문\n줄바꿈", tech_stack: "React, TypeScript\nSQLite", dev_tools: "Git\n", image_url: "/one.png\nhttps://example.com/two.png", category: "personal", display_group: "hidden", development_status: "unknown", deployment_status: "unknown", description_format: "markdown", status: "completed", order_index: "0", diagrams: "[]", featured: "on" });
const flow = { kind: "flow", title: "흐름", caption: "설명", steps: [{ label: "입력" }, { label: "결과", detail: "출력" }] };
test("form strings preserve multiline text and omit file contents", () => {
  const form = new FormData(); form.set("hero_title", "첫 줄\r\n둘째 줄\r셋째 줄"); form.set("image", new File(["file"], "image.png"));
  assert.deepEqual(readForm(form), { hero_title: "첫 줄\n둘째 줄\n셋째 줄" });
  assert.deepEqual(splitEntries(" React, TS\r\n SQLite, ,\n"), ["React", "TS", "SQLite"]);
  assert.deepEqual(splitEntries("설계, 구현\n사용자 경험\n", true), ["설계, 구현", "사용자 경험"]);
});
test("row movement is immutable and boundary moves are no-ops", () => {
  const rows = [{ label: "a" }, { label: "b" }, { label: "c" }];
  assert.deepEqual(moveRow(rows, 1, -1).map(row => row.label), ["b", "a", "c"]);
  assert.deepEqual(moveRow(rows, 1, 1).map(row => row.label), ["a", "c", "b"]);
  assert.deepEqual(rows.map(row => row.label), ["a", "b", "c"]);
  assert.equal(moveRow(rows, 0, -1), rows); assert.equal(moveRow(rows, 2, 1), rows); assert.equal(moveRow(rows, -1, 1), rows);
});
test("strict structured writes accept all supported diagram variants and empty legacy fields", () => {
  const diagrams = [flow, { kind: "compare", title: "비교", caption: "설명", section: "본문", columns: [{ label: "전", steps: [{ label: "A" }] }, { label: "후", steps: [{ label: "B" }] }] }, { kind: "layers", title: "계층", caption: "설명", layers: [{ label: "UI" }] }];
  assert.deepEqual(JSON.parse(structuredInput("diagrams", JSON.stringify(diagrams))), diagrams);
  assert.equal(structuredInput("work_groups", ""), "[]");
  assert.equal(structuredInput("achievements", "[]"), "[]");
});
test("strict writes reject malformed JSON, non-arrays, invalid rows and nested parser losses", () => {
  for (const value of ["{", "{}", "null", '["text"]', JSON.stringify([{ ...flow, steps: [{ label: "valid" }, { label: "" }] }]), JSON.stringify([{ ...flow, extra: "lost" }]), JSON.stringify([{ ...flow, kind: "svg" }]), JSON.stringify([{ kind: "compare", title: "비교", caption: "설명", columns: [{ label: "A", steps: [{ label: "valid" }] }, { label: "B", steps: [{ label: "valid" }, { detail: "lost" }] }] }])]) assert.throws(() => structuredInput("diagrams", value), /개념도/);
  assert.throws(() => structuredInput("work_groups", '[{"title":"그룹","items":["유효",3]}]'), /업무 그룹/);
  assert.throws(() => structuredInput("work_groups", '[{"title":"그룹","items":["유효","  "]}]'), /업무 그룹/);
  assert.throws(() => structuredInput("achievements", '[{"label":"성과","value":"10","evidence":" "}]'), /근거/);
});
test("project validates enums, real calendar dates, URL protocols, integer order without coercion", () => {
  assert.deepEqual(validateProject(project()), {});
  const invalid = validateProject({ ...project(), category: "oops", display_group: "oops", development_status: "oops", deployment_status: "oops", description_format: "html", status: "oops", started_at: "2025-02-29", ended_at: "2026-13", order_index: "1.5", demo_url: "javascript:alert(1)", github_url: "https://user:pass@example.com", image_url: "//example.com/image", diagrams: "broken" });
  for (const key of ["category", "display_group", "development_status", "deployment_status", "description_format", "status", "started_at", "ended_at", "order_index", "demo_url", "github_url", "image_url", "diagrams"]) assert.ok(invalid[key], key);
  assert.ok(validateProject({ ...project(), started_at: "2026-11-30", ended_at: "2026-11-01" }).ended_at);
  assert.deepEqual(validateProject({ ...project(), started_at: "2024-02-29", ended_at: "2024-03", github_url: "https://example.com" }), {});
  assert.deepEqual(validateProject({ ...project(), category: "custom" }, "custom"), {});
  for (const value of ["", "abc", "1e3", "1.2", "9007199254740992", undefined]) assert.ok(orderError(value));
  for (const value of ["0", "-2", "12"]) assert.equal(orderError(value), undefined);
});
test("project bindings preserve legacy status and new fields, JSON arrays and line breaks", () => {
  const values = { ...project(), subtitle: "부제", role: "담당", period_label: "기간", status_label: "직접 지정", started_at: "2026-01", ended_at: "2026-02", demo_label: "서비스", diagrams: JSON.stringify([flow]) };
  const result = projectBindings(values);
  assert.equal(result.featured, 1); assert.equal(result.order_index, 0); assert.equal(result.long_description, "## 본문\n줄바꿈");
  assert.deepEqual(JSON.parse(String(result.tech_stack)), ["React", "TypeScript", "SQLite"]);
  assert.deepEqual(JSON.parse(String(result.image_url)), ["/one.png", "https://example.com/two.png"]);
  for (const key of ["subtitle", "role", "period_label", "status_label", "started_at", "ended_at", "demo_label", "status"] as const) assert.equal(result[key], values[key]);
  assert.equal(projectBindings({ ...project(), featured: "" }).featured, 0);
});
test("experience accepts legacy description and validates evidence, links, dates", () => {
  const base = { company_name: "회사", position: "직무", start_date: "2023-02", order_index: "1", description: "기존\n설명" };
  assert.deepEqual(validateExperience(base, []), {});
  const structured = { ...base, achievements: '[{"label":"성과","value":"10","evidence":"보고"}]', work_groups: '[{"title":"업무","items":["기여"],"project_key":"existing"}]' };
  assert.deepEqual(validateExperience(structured, ["existing"]), {});
  assert.ok(validateExperience(structured, []).work_groups);
  assert.ok(validateExperience({ ...base, achievements: '[{"label":"성과","value":"10"}]' }, []).achievements);
  assert.ok(validateExperience({ ...base, start_date: "2023-02-01" }, []).start_date);
  assert.ok(validateExperience({ ...base, end_date: "2022-01" }, []).end_date);
  assert.deepEqual(validateExperience({ ...base, end_date: "2022-01", is_current: "on" }, []), {});
});
test("skill groups and assignments reject invalid enum/key/order/reference values", () => {
  const group = { label: "그룹", group_key: "ui-design", tier: "core", order_index: "0" };
  assert.deepEqual(validateSkillGroup(group), {});
  assert.ok(validateSkillGroup({ ...group, tier: "invalid" }).tier);
  assert.ok(validateSkillGroup({ ...group, group_key: "Bad Key" }).group_key);
  assert.ok(validateSkillGroup({ ...group, order_index: "x" }).order_index);
  assert.ok(validateSkillGroup({ ...group, label: " " }).label);
  const skill = { name: "React", category: "frontend", proficiency: "2", group_id: "1", order_index: "0" };
  assert.deepEqual(validateSkill(skill, [1]), {});
  assert.deepEqual(validateSkill({ ...skill, group_id: "" }, []), {});
  assert.ok(validateSkill(skill, []).group_id);
  assert.ok(validateSkill({ ...skill, group_id: "1e0" }, [1]).group_id);
  assert.ok(validateSkill({ ...skill, category: "unsupported", proficiency: "5", name: " " }, []).category);
  assert.ok(validateSkill({ ...skill, proficiency: "5" }, [1]).proficiency);
  assert.deepEqual(validateSkill({ ...skill, category: "legacy" }, [1], "legacy"), {});
});

test("personal info errors identify invalid fields without altering submitted multiline values", () => {
  const values = { name: "작성자", hero_title: "첫 줄\n둘째 줄", email: "user@example.com", github: "https://example.com", velog: "" };
  assert.deepEqual(validatePersonalInfo(values), {});
  assert.equal(values.hero_title, "첫 줄\n둘째 줄");
  const errors = validatePersonalInfo({ ...values, name: " ", email: "invalid", github: "javascript:alert(1)", velog: "ftp://example.com" });
  assert.deepEqual(Object.keys(errors).sort(), ["email", "github", "name", "velog"]);
});

test("experience work group links must be http(s) URLs", () => {
  const base = { company_name: "회사", position: "직무", start_date: "2023-02", order_index: "1" };
  assert.deepEqual(validateExperience({ ...base, work_groups: '[{"title":"업무","items":["정리"],"blog_url":"https://velog.io/@me/a","github_url":"https://github.com/me/r"}]' }, []), {});
  assert.match(validateExperience({ ...base, work_groups: '[{"title":"업무","items":["정리"],"blog_url":"velog.io/a"}]' }, []).work_groups, /http\(s\)/);
});


test("image descriptions are stored alongside valid URLs and achievement links are validated", () => {
  const values = { ...project(), image_url: "/one.png\nhttps://example.com/two.png | 두 번째 | 설명\n/three.png | " };
  assert.deepEqual(validateProject(values), {});
  assert.deepEqual(JSON.parse(String(projectBindings(values).image_url)), ["/one.png", { src: "https://example.com/two.png", alt: "두 번째 | 설명" }, "/three.png"]);
  assert.ok(validateProject({ ...values, image_url: "javascript:alert(1) | 설명" }).image_url);
  assert.ok(validateProject({ ...values, image_url: "| 설명" }).image_url);
  const experience = { company_name: "회사", position: "직무", start_date: "2023-02", order_index: "1", achievements: '[{"label":"성과","value":"10","evidence":"보고","project_key":"existing"}]' };
  assert.deepEqual(validateExperience(experience, ["existing"]), {});
  assert.ok(validateExperience(experience, []).achievements);
  assert.deepEqual(JSON.parse(structuredInput("achievements", experience.achievements)), JSON.parse(experience.achievements));
});
