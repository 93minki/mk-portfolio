import assert from "node:assert/strict";
import test from "node:test";
import { parseJsonArray, parseStringArray, parseTechStack, parseImageUrls, parseImages, parseDevTools, parseHeroKeywords, parseTechTags, parseDiagrams, parseWorkGroups, parseAchievements } from "./parsers.ts";
import { formatProjectDate, formatProjectPeriod, getProjectStatusLabel, getProjectCategoryLabel, getDisplayGroupLabel, getProjectLinks, safeHttpUrl } from "./project.ts";

test("array parsers handle malformed, scalar, null, mixed and empty DB fields", () => {
  for (const parser of [parseJsonArray, parseStringArray, parseTechStack, parseDevTools, parseHeroKeywords, parseTechTags]) {
    for (const input of [undefined, null, 12, {}, "", "[broken", "null", '"string"', '{"x": 1}', "true"]) assert.deepEqual(parser(input), []);
  }
  for (const parser of [parseStringArray, parseTechStack, parseDevTools, parseHeroKeywords, parseTechTags]) {
    assert.deepEqual(parser('[" React ", null, {}, 42, "", "TypeScript"]'), ["React", "TypeScript"]);
    assert.deepEqual(parser(["A", "B"]), ["A", "B"]);
  }
});

test("images support arrays and legacy newline paths without trusting malformed JSON", () => {
  assert.deepEqual(parseImageUrls('["/first.png", null, 1, "/second.png"]'), ["/first.png", "/second.png"]);
  assert.deepEqual(parseImageUrls(" /first.png \r\n\n https://example.com/second.png "), ["/first.png", "https://example.com/second.png"]);
  assert.deepEqual(parseImageUrls("/single.png"), ["/single.png"]);
  for (const input of [null, undefined, "null", '"scalar"', '{"image":"/test.png"}', '["broken"', ""]) assert.deepEqual(parseImageUrls(input), []);
});

test("period uses actual precision and override without fabricating dates or ongoing status", () => {
  assert.equal(formatProjectDate("2026-11"), "2026.11");
  assert.equal(formatProjectDate("2026-11-09"), "2026.11.09");
  assert.equal(formatProjectDate("2024-02-29"), "2024.02.29");
  for (const date of ["2025-02-29", "2024-04-31", "2024-13", "2024-00", "2024-01-00", "0000-01", "2024", null]) assert.equal(formatProjectDate(date), null);
  assert.equal(formatProjectPeriod({ started_at: "2025-01", ended_at: "2025-02-03" }), "2025.01 ~ 2025.02.03");
  assert.equal(formatProjectPeriod({ started_at: "2025-01" }), "2025.01");
  assert.equal(formatProjectPeriod({ ended_at: "2025-02" }), "2025.02");
  assert.equal(formatProjectPeriod({ period_label: "최초 제작 및 개편", started_at: "2025-01" }), "최초 제작 및 개편");
  assert.equal(formatProjectPeriod({}), null);
});

test("statuses/categories/groups use Korean labels and safe unknown fallbacks", () => {
  assert.equal(getProjectStatusLabel({ status_label: "공개 배포 경험", deployment_status: "deployed" }), "공개 배포 경험");
  assert.equal(getProjectStatusLabel({ development_status: "discontinued", deployment_status: "not_deployed" }), "개발 중단 · 미배포");
  assert.equal(getProjectStatusLabel({ development_status: "completed", deployment_status: "retired" }), "개발 완료 · 배포 중단");
  assert.equal(getProjectStatusLabel({ status: "archived" }), "보관");
  for (const value of ["custom-enum", "__proto__", "constructor", "", null, undefined]) {
    assert.equal(getProjectStatusLabel({ deployment_status: value, development_status: value, status: value }), "상태 미확인");
    assert.equal(getProjectCategoryLabel(value), "기타 프로젝트");
    assert.equal(getDisplayGroupLabel(value), "기타 프로젝트");
  }
  assert.equal(getProjectCategoryLabel("research"), "사내 연구");
  for (const category of ["personal", "work", "client", "study", "team"]) assert.notEqual(getProjectCategoryLabel(category), category);
  assert.equal(getDisplayGroupLabel("professional"), "실무 프로젝트");
  assert.equal(getDisplayGroupLabel("research_other"), "기술 연구 및 기타 프로젝트");
  assert.equal(getDisplayGroupLabel("hidden"), "비공개");
  for (const deployment_status of ["deployed", "field_used", "store_published", "internal_use", "poc"]) assert.notEqual(getProjectStatusLabel({ deployment_status }), deployment_status);
});

test("link policy rejects unsafe URLs and hides demos for all prohibited states", () => {
  for (const value of ["javascript:alert(1)", "data:text/html,test", "//example.com", "/local", "ftp://example.com", "https://", "https://user:pass@example.com", "https://example.com\n/path", "https://example.com\\path", "http:example.com", null]) assert.equal(safeHttpUrl(value), null);
  assert.equal(safeHttpUrl(" https://example.com/demo "), "https://example.com/demo");
  for (const deployment_status of ["retired", "not_deployed", "poc"]) {
    const links = getProjectLinks({ deployment_status, demo_url: "https://example.com/demo", github_url: "https://example.com/code" });
    assert.equal(links.demo, null);
    assert.equal(links.github?.label, "GitHub");
  }
  assert.equal(getProjectLinks({ demo_url: "http://example.com", demo_label: "공식 홈페이지" }).demo?.label, "공식 홈페이지");
  assert.equal(getProjectLinks({ demo_url: "https://example.com" }).demo?.label, "서비스 보기");
  assert.equal(getProjectLinks({ deployment_status: "store_published", demo_url: "https://example.com" }).demo?.label, "스토어 보기");
  assert.deepEqual(getProjectLinks({ demo_url: "javascript:alert(1)" }), { demo: null, github: null });
});

test("diagrams validate each kind, discard invalid entries/nodes and omit unknown properties", () => {
  const base = { title: "구조", caption: "일반화한 개념도", section: "설계" };
  const step = { label: "입력", detail: "설명" };
  const valid = [
    { ...base, kind: "flow", steps: [step] },
    { ...base, kind: "layers", layers: [step] },
    { ...base, kind: "compare", columns: [{ label: "이전", steps: [step] }, { label: "이후", steps: [step] }] },
  ];
  assert.deepEqual(parseDiagrams(JSON.stringify(valid)), valid);
  assert.deepEqual(parseDiagrams([...valid, null, { ...base, kind: "html", html: "<script/>" }, { ...base, kind: "flow", steps: [] }, { kind: "flow", steps: [step] }]), valid);
  assert.deepEqual(parseDiagrams([{ ...base, kind: "flow", steps: [null, { label: 1 }, step], html: "<script/>" }]), [valid[0]]);
  assert.deepEqual(parseDiagrams([{ ...base, kind: "compare", columns: [{ label: "혼자", steps: [step] }] }]), []);
  assert.deepEqual(parseDiagrams("broken"), []);
});

test("experience parsing keeps useful groups and requires evidence with every achievement", () => {
  const validGroup = { title: "개발", items: ["기능 구현"], project_key: "sample" };
  assert.deepEqual(parseWorkGroups(JSON.stringify([validGroup, null, { title: "", items: ["x"] }, { title: "빈 그룹", items: [] }])), [validGroup]);
  assert.deepEqual(parseWorkGroups([{ title: "업무", items: [null, "기능"] }]), [{ title: "업무", items: ["기능"] }]);
  const achievement = { label: "검증", value: "1회", evidence: "샘플 기록" };
  assert.deepEqual(parseAchievements([achievement, { label: "검증", value: "2회" }, { ...achievement, evidence: " " }, { ...achievement, value: 1 }]), [achievement]);
  assert.deepEqual(parseWorkGroups("legacy plain text\nsecond line"), []);
  assert.deepEqual(parseAchievements("broken"), []);
});

test("work groups keep http(s) blog and GitHub links and reject unsafe ones", () => {
  const linked = { title: "협업 개선", items: ["정리"], blog_url: "https://velog.io/@me/post", github_url: "https://github.com/me/repo" };
  assert.deepEqual(parseWorkGroups([linked]), [linked]);
  assert.deepEqual(parseWorkGroups([{ ...linked, blog_url: "javascript:alert(1)" }]), []);
  assert.deepEqual(parseWorkGroups([{ ...linked, github_url: "" }]), []);
});


test("image descriptions and achievement project keys are preserved when present", () => {
  const images = ["/one.png", { src: "/two.png", alt: "설명" }, { src: "/three.png", alt: " " }, { src: "" }];
  assert.deepEqual(parseImages(JSON.stringify(images)), [{ src: "/one.png" }, { src: "/two.png", alt: "설명" }, { src: "/three.png" }]);
  assert.deepEqual(parseImageUrls(images), ["/one.png", "/two.png", "/three.png"]);
  const base = { label: "항목", value: "값", evidence: "근거" };
  assert.deepEqual(parseAchievements([{ ...base, project_key: "project" }, base, { ...base, project_key: " " }, { ...base, project_key: 1 }]), [{ ...base, project_key: "project" }, base, base, base]);
});
