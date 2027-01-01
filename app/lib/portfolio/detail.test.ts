import assert from "node:assert/strict";
import test from "node:test";
import { prepareProjectDetail, type DetailProjectRow } from "./detail.ts";

const row: DetailProjectRow = {
  title: "예시 프로젝트", description: "소개", long_description: "## 일반 텍스트\n둘째 줄",
  description_format: "plain", category: "personal", status: "completed", tech_stack: '["React", "TypeScript"]',
  deployment_status: "retired", github_url: "https://github.com/example/project",
  demo_url: "https://private-demo.example.com", dev_tools: '["도구"]',
};

test("public detail projection removes rejected links and internal fields before serialization", () => {
  const result = prepareProjectDetail({ ...row, created_at: "private-date", content_key: "private-key", extra: "secret" } as DetailProjectRow);
  const serialized = JSON.stringify(result);
  for (const privateValue of ["private-demo", "demo_url", "created_at", "content_key", "secret", "private-date", "private-key"]) {
    assert.equal(serialized.includes(privateValue), false, privateValue);
  }
  assert.deepEqual(result.links, [{ href: row.github_url, label: "GitHub" }]);
  assert.equal(result.body, row.long_description);
  assert.equal(result.format, "plain");
  assert.equal(result.period, null);
  assert.deepEqual(result.techStack, ["React", "TypeScript"]);
  assert.deepEqual(result.devTools, ["도구"]);
});

test("public detail uses shared link labels and parsers with graceful empty values", () => {
  const result = prepareProjectDetail({ ...row, deployment_status: "deployed", demo_label: "공식 홈페이지", description_format: "markdown", diagrams: "broken", image_url: '["/image.png", {"src":"/two.png","alt":"설명"}, {"src":"javascript:alert(1)","alt":"unsafe"}, "mailto:a@b.com"]' });
  assert.equal(result.links[1].label, "공식 홈페이지");
  assert.equal(result.format, "markdown");
  assert.deepEqual(result.diagrams, []);
  assert.deepEqual(result.images, [{ src: "/image.png" }, { src: "/two.png", alt: "설명" }]);
});
