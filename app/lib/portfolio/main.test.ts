import assert from "node:assert/strict";
import test from "node:test";
import { formatExperiencePeriod, getCurrentRoleLine, getVelogUsername, prepareExperience, prepareSkillSections } from "./main.ts";
import type { MainProject } from "./main.ts";
import type { Experience } from "../../types/experience.ts";
import type { Skill, SkillGroup } from "../../types/skill.ts";

const experience: Experience = {
  id: 1, company_name: "예시 회사", position: "개발자", description: "첫 번째 줄\n두 번째 줄",
  start_date: "2020-01", end_date: null, is_current: false, location: null,
  order_index: 0, created_at: "", updated_at: "",
};
const project: MainProject = {
  id: 42, content_key: "example", title: "예시", description: "소개", tech_stack: "[]",
  category: "work", status: "completed", display_group: "professional",
};
const skill: Skill = {
  id: 1, name: "React", category: "frontend", proficiency: 99, icon_name: "react",
  order_index: 0, created_at: "", group_id: 1,
};
const group: SkillGroup = {
  id: 1, group_key: "frontend", label: "프론트엔드", tier: "core", order_index: 0,
  created_at: "", updated_at: "",
};

test("experience period only claims current employment from is_current", () => {
  assert.equal(formatExperiencePeriod(experience), "2020.01");
  assert.equal(formatExperiencePeriod({ ...experience, is_current: true }), "2020.01 — 현재");
  assert.equal(formatExperiencePeriod({ ...experience, end_date: "2022-03" }), "2020.01 — 2022.03");
  assert.equal(formatExperiencePeriod({ ...experience, start_date: "bad" }), null);
});

test("experience links resolve content keys only for visible projects, preserving unresolved text", () => {
  const data = { ...experience, work_groups: JSON.stringify([
    { title: "공개 업무", items: ["구현"], project_key: "example" },
    { title: "비공개 업무", items: ["설명"], project_key: "hidden" },
    { title: "미등록 업무", items: ["설명"], project_key: "missing" },
  ]) };
  const result = prepareExperience(data, [project, { ...project, id: 43, content_key: "hidden", display_group: "hidden" }]);
  assert.deepEqual(result.workGroups.map(item => item.projectId), [42, undefined, undefined]);
  assert.deepEqual(result.workGroups.map(item => item.projectTitle), ["예시", undefined, undefined]);
  assert.equal(result.workGroups.length, 3);
  assert.equal(result.description, null);
  assert.equal(prepareExperience({ ...experience, work_groups: "broken" }, []).description, experience.description);
  assert.deepEqual(prepareExperience({ ...experience, achievements: '[{"label":"수치","value":"100"}]' }, []).achievements, []);
});

test("grouped skills follow tiers/order, hide ungrouped skills and omit proficiency from public data", () => {
  const result = prepareSkillSections([
    { ...group, id: 2, group_key: "extra", tier: "additional", order_index: -1 }, group,
  ], [
    { ...skill, id: 2, name: "Hidden skill", group_id: null },
    { ...skill, id: 3, name: "First", order_index: -1 }, skill,
    { ...skill, id: 4, name: "Extra", group_id: 2 },
  ]);
  assert.deepEqual(result.map(section => section.key), ["core", "additional"]);
  assert.deepEqual(result[0].groups[0].skills.map(item => item.name), ["First", "React"]);
  assert.equal(JSON.stringify(result).includes("Hidden skill"), false);
  assert.equal(JSON.stringify(result).includes("proficiency"), false);
});

test("legacy skills retain known and unknown categories including prototype-like names", () => {
  const result = prepareSkillSections([], [skill,
    { ...skill, id: 2, category: "others" }, { ...skill, id: 3, category: "custom" },
    { ...skill, id: 4, category: "__proto__" },
  ]);
  assert.deepEqual(result[0].groups.map(item => item.key), ["frontend", "others", "__proto__", "custom"]);
  assert.equal(result[0].groups.flatMap(item => item.skills).length, 4);
  assert.deepEqual(prepareSkillSections([], []), []);
});

test("RSS account comes from a valid configured Velog URL", () => {
  assert.equal(getVelogUsername("https://velog.io/@example/posts"), "example");
  assert.equal(getVelogUsername("https://velog.io/@another-user"), "another-user");
  for (const value of [undefined, "", "https://example.com/@example", "https://velog.io.example.com/@example", "javascript:alert(1)", "https://velog.io/"]) {
    assert.equal(getVelogUsername(value), null);
  }
});

test("experience work groups expose blog and GitHub links even without a project", () => {
  const data = { ...experience, work_groups: JSON.stringify([{ title: "협업 개선", items: ["정리"], blog_url: "https://velog.io/@me/post", github_url: "https://github.com/me/repo" }]) };
  const [group] = prepareExperience(data, []).workGroups;
  assert.equal(group.projectId, undefined);
  assert.deepEqual(group.links, [{ label: "블로그", href: "https://velog.io/@me/post" }, { label: "GitHub", href: "https://github.com/me/repo" }]);
});


test("current role line uses the first current experience and nonempty fields", () => {
  const previous = prepareExperience(experience, []);
  const current = prepareExperience({ ...experience, is_current: true }, []);
  assert.equal(getCurrentRoleLine([previous, current, { ...current, company: "다른 회사" }]), "예시 회사 · 개발자 · 2020.01 — 현재");
  assert.equal(getCurrentRoleLine([previous]), null);
  assert.equal(getCurrentRoleLine([{ ...current, company: " ", period: null }]), "개발자");
});
