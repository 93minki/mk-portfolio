import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";
import Database from "better-sqlite3";
import { applyContent, updatePortfolio } from "./portfolio-content-update.mjs";
import { backupDatabase } from "./db-backup.mjs";
import { migrate, LATEST_VERSION } from "../app/db/migrations.mjs";
import { databaseFixture, fixture, snapshot } from "./fixtures/database.mjs";

const cli = fileURLToPath(new URL("./portfolio-content-update.mjs", import.meta.url));
const contentPath = fileURLToPath(new URL("./fixtures/portfolio-content.json", import.meta.url));
function runCli(args) { return spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" }); }

test("applies all entities, keeps IDs/assets/BLOB/contact/proficiency and reruns unchanged", async t => {
  const { db, path } = databaseFixture(t);
  const before = snapshot(db).rows;
  const first = await updatePortfolio({ dbPath: path, content: fixture, apply: true });
  assert.equal(first.previousVersion, 0);
  assert.equal(first.version, LATEST_VERSION);
  assert.ok(first.changes.some(item => item.status === "created"));
  const project = db.prepare("SELECT * FROM projects WHERE id = 10").get();
  assert.equal(project.title, "Renamed Project");
  assert.equal(project.subtitle, "샘플 부제");
  assert.equal(project.tech_stack, '["TypeScript"]');
  for (const key of ["created_at", "image_url", "github_url", "demo_url"]) assert.equal(project[key], before.projects[0][key]);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM projects").get().count, 6);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM skills").get().count, 3);
  const skill = db.prepare("SELECT * FROM skills WHERE id = 8").get();
  assert.equal(skill.name, "Sample Query");
  assert.equal(skill.icon_name, "original-icon");
  assert.equal(skill.proficiency, 4);
  assert.ok(skill.group_id);
  assert.equal(db.prepare("SELECT group_id FROM skills WHERE id = 9").get().group_id, null);
  const experience = db.prepare("SELECT * FROM experiences WHERE id = 5").get();
  assert.equal(experience.company_name, "Sample Studio");
  assert.equal(experience.description, "Legacy\nwork");
  assert.equal(experience.start_date, "2020-01");
  assert.deepEqual(JSON.parse(experience.achievements), fixture.experiences[0].achievements);
  assert.deepEqual(db.prepare("SELECT * FROM profile_image").all(), before.profile_image);
  assert.equal(db.prepare("SELECT value FROM personal_info WHERE key = 'email'").get().value, "sample@example.invalid");
  const once = snapshot(db);
  const second = await updatePortfolio({ dbPath: path, content: fixture, apply: true });
  assert.ok(second.changes.every(item => item.status === "unchanged"));
  assert.deepEqual(snapshot(db), once);
});

for (const wal of [false, true]) {
  test(`dry-run preserves source bytes/schema/data (${wal ? 'live WAL' : 'rollback journal'})`, async t => {
    const { db, path } = databaseFixture(t, { wal });
    const before = snapshot(db);
    const bytes = readFileSync(path);
    const walBytes = wal ? readFileSync(`${path}-wal`) : null;
    const report = await updatePortfolio({ dbPath: path, content: fixture });
    assert.equal(report.mode, "dry-run");
    assert.equal(report.version, LATEST_VERSION);
    assert.ok(report.changes.some(item => item.id === 10 && item.status === "updated"));
    assert.deepEqual(snapshot(db), before);
    assert.deepEqual(readFileSync(path), bytes);
    if (wal) assert.deepEqual(readFileSync(`${path}-wal`), walBytes);
  });
}

test("content key takes precedence over conflicting title matches after rename", t => {
  const { db } = databaseFixture(t);
  applyContent(db, fixture);
  db.exec("UPDATE projects SET title = 'Original Project' WHERE id = 30");
  const report = applyContent(db, fixture);
  assert.ok(report.some(item => item.entity === "projects[0]" && item.id === 10 && item.status === "unchanged"));
});

test("preserve_content allows only placement/status metadata even if protected fields are explicit", t => {
  const { db } = databaseFixture(t);
  migrate(db);
  const before = db.prepare("SELECT * FROM projects WHERE id = 20").get();
  applyContent(db, { version: 1, projects: [{ ...fixture.projects[1], title: "Must not replace", description: "Must not replace", long_description: "Must not replace", image_url: [], tech_stack: [], github_url: null, demo_url: null, started_at: "2024-01", ended_at: "2024-02", period_label: "Must not replace", featured: true, order_index: 999, development_status: "discontinued", status_label: "Must not replace", description_format: "markdown" }] });
  const after = db.prepare("SELECT * FROM projects WHERE id = 20").get();
  for (const key of Object.keys(before)) {
    if (!["content_key", "display_group", "deployment_status", "development_status", "status_label", "order_index", "featured", "updated_at"].includes(key)) assert.deepEqual(after[key], before[key], key);
  }
  assert.equal(after.order_index, 999);
  assert.equal(after.featured, 1);
  assert.equal(after.development_status, "discontinued");
  assert.equal(after.status_label, "Must not replace");
  assert.equal(after.content_key, "preserved-project");
  assert.equal(after.display_group, "research_other");
  assert.equal(after.deployment_status, "retired");
});

test("missing preserved/non-create projects and unmatched companies are skipped", t => {
  const { db } = databaseFixture(t, { seed: false });
  const report = applyContent(db, { version: 1, projects: [{ ...fixture.projects[1], create_if_missing: true }, fixture.projects[0]], experiences: fixture.experiences });
  assert.ok(report.every(item => item.status === "skipped"));
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM projects").get().count, 0);
});

test("explicit image_url replaces images; omitted values keep legacy images", t => {
  const { db } = databaseFixture(t);
  applyContent(db, { version: 1, projects: [{ ...fixture.projects[0], image_url: ["/new.png"] }] });
  assert.equal(db.prepare("SELECT image_url FROM projects WHERE id = 10").get().image_url, '["/new.png"]');
  applyContent(db, { version: 1, projects: [{ content_key: "sample-project", image_url: null }] });
  assert.equal(db.prepare("SELECT image_url FROM projects WHERE id = 10").get().image_url, null);
});

for (const kind of ["project", "skill", "experience"]) {
  test(`${kind} alias ambiguity aborts all writes including migration`, t => {
    const { db } = databaseFixture(t);
    if (kind === "project") db.exec("UPDATE projects SET title = 'Original Project' WHERE id = 30");
    if (kind === "skill") db.exec("INSERT INTO skills (name, category) VALUES ('Sample Query', 'custom')");
    if (kind === "experience") db.exec("INSERT INTO experiences (company_name, position, start_date) VALUES ('Sample Studio', 'Developer', '2020-01')");
    const before = snapshot(db);
    assert.throws(() => applyContent(db, fixture), /conflict/);
    assert.deepEqual(snapshot(db), before);
  });
}

test("CLI conflicts exit non-zero without printing partial successes or writing schema", t => {
  const { db, path } = databaseFixture(t);
  db.exec("UPDATE projects SET title = 'Original Project' WHERE id = 30");
  const before = snapshot(db);
  const result = runCli(["--db", path, "--content", contentPath, "--apply"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /conflict/);
  assert.equal(result.stdout, "");
  assert.deepEqual(snapshot(db), before);
});

test("database error midway rolls back earlier entities and migration", t => {
  const { db } = databaseFixture(t);
  db.exec("CREATE TRIGGER reject_sample BEFORE INSERT ON projects BEGIN SELECT RAISE(ABORT, 'test failure'); END");
  const before = snapshot(db);
  assert.throws(() => applyContent(db, fixture), /test failure/);
  assert.deepEqual(snapshot(db), before);
});

test("duplicate content targets, keys and group assignments conflict", t => {
  const { db } = databaseFixture(t);
  const before = snapshot(db);
  const cases = [
    { version: 1, projects: [fixture.projects[0], fixture.projects[0]] },
    { version: 1, projects: [fixture.projects[0], { ...fixture.projects[0], content_key: "another-key" }] },
    { version: 1, skill_groups: [fixture.skill_groups[0], fixture.skill_groups[0]] },
    { version: 1, skill_groups: [{ ...fixture.skill_groups[0], skills: [fixture.skill_groups[0].skills[0], fixture.skill_groups[0].skills[0]] }] },
    { version: 1, experiences: [fixture.experiences[0], fixture.experiences[0]] },
  ];
  for (const content of cases) {
    assert.throws(() => applyContent(db, content), /conflict/);
    assert.deepEqual(snapshot(db), before);
  }
});

test("unlisted skills detach without deletion; omitted skill_groups leaves them alone", t => {
  const { db } = databaseFixture(t);
  applyContent(db, fixture);
  applyContent(db, { version: 1, personal_info: { title: "다른 직무" } });
  assert.ok(db.prepare("SELECT group_id FROM skills WHERE id = 8").get().group_id);
  applyContent(db, { version: 1, skill_groups: [] });
  assert.ok(db.prepare("SELECT group_id FROM skills").all().every(skill => skill.group_id === null));
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM skills").get().count, 3);
});

test("malformed JSON and invalid content fail safely without leaking input", t => {
  const { db, path } = databaseFixture(t);
  const before = snapshot(db);
  const result = runCli(["--db", path, "--content", fileURLToPath(new URL("./fixtures/malformed-content.json", import.meta.url)), "--apply"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /not valid JSON/);
  for (const content of [null, { version: 2 }, { version: 1, projects: {} },
    { version: 1, personal_info: { secret: "PRIVATE_SENTINEL" } },
    { version: 1, projects: [{ content_key: "test", started_at: "2025-02-30" }] },
    { version: 1, projects: [{ content_key: "test", tech_stack: "not-an-array" }] },
    { version: 1, experiences: [{ match_company: ["Example Studio"], achievements: [{ label: "Count", value: "1", evidence: " " }] }] },
    { version: 1, projects: [{ content_key: "test", diagrams: [{ kind: "raw-html", title: "Title", caption: "Caption" }] }] },
  ]) {
    assert.throws(() => applyContent(db, content), error => !error.message.includes("PRIVATE_SENTINEL"));
    assert.deepEqual(snapshot(db), before);
  }
});

test("missing DB is refused in both modes and is never created", async t => {
  const { directory } = databaseFixture(t);
  const path = join(directory, "missing.sqlite");
  for (const apply of [false, true]) {
    await assert.rejects(updatePortfolio({ dbPath: path, content: fixture, apply }));
    assert.equal(existsSync(path), false);
    const result = runCli(["--db", path, "--content", contentPath, apply ? "--apply" : "--dry-run"]);
    assert.equal(result.status, 1);
    assert.equal(existsSync(path), false);
  }
});

test("CLI defaults to dry-run and rejects ambiguous/unknown options", t => {
  const { db, path } = databaseFixture(t);
  const before = snapshot(db);
  const result = runCli(["--db", path, "--content", contentPath]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).mode, "dry-run");
  for (const args of [[], ["--apply", "--dry-run"], ["--unknown"], ["--db", path, "--db", path]]) {
    assert.equal(runCli(args).status, 1);
  }
  assert.deepEqual(snapshot(db), before);
});

test("backup includes committed WAL/BLOB and refuses existing destination", async t => {
  const { db, path, directory } = databaseFixture(t, { wal: true });
  const destination = join(directory, "backup.sqlite");
  await backupDatabase(path, destination);
  const copy = new Database(destination, { readonly: true });
  try { assert.deepEqual(snapshot(copy), snapshot(db)); } finally { copy.close(); }
  const bytes = readFileSync(destination);
  await assert.rejects(backupDatabase(path, destination), /EEXIST/);
  assert.deepEqual(readFileSync(destination), bytes);
  await assert.rejects(backupDatabase(path, path), /EEXIST/);
  const missing = join(directory, "absent.sqlite");
  const missingOut = join(directory, "unused.sqlite");
  await assert.rejects(backupDatabase(missing, missingOut));
  assert.equal(existsSync(missing), false);
  assert.equal(existsSync(missingOut), false);
});
