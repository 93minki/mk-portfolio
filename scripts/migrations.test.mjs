import assert from "node:assert/strict";
import test from "node:test";
import { migrate, LATEST_VERSION } from "../app/db/migrations.mjs";
import { databaseFixture, snapshot } from "./fixtures/database.mjs";

for (const seed of [false, true]) {
  test(`migration handles ${seed ? 'populated old' : 'fresh'} schema, preserves old fields, and is idempotent`, t => {
    const { db } = databaseFixture(t, { seed });
    const before = snapshot(db);
    assert.equal(migrate(db), LATEST_VERSION);
    assert.equal(db.pragma("user_version", { simple: true }), LATEST_VERSION);
    for (const [table, rows] of Object.entries(before.rows)) {
      const actual = db.prepare(`SELECT * FROM "${table}" ORDER BY rowid`).all();
      assert.equal(actual.length, rows.length);
      rows.forEach((row, index) => {
        for (const key of Object.keys(row)) assert.deepEqual(actual[index][key], row[key], `${table}.${key}`);
      });
    }
    const once = snapshot(db);
    migrate(db);
    assert.deepEqual(snapshot(db), once);
    assert.ok(db.pragma("table_info(projects)").some(column => column.name === "subtitle"));
    assert.ok(db.pragma("table_info(experiences)").some(column => column.name === "achievements"));
    assert.ok(db.pragma("table_info(skills)").some(column => column.name === "group_id"));
    assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE name = 'skill_groups'").get());
  });
}

test("backfills every legacy visibility case without inferring development or deployment state", t => {
  const { db } = databaseFixture(t);
  migrate(db);
  const rows = db.prepare("SELECT id, display_group, description_format, development_status, deployment_status FROM projects ORDER BY id").all();
  assert.deepEqual(rows.map(row => row.display_group), ["personal", "hidden", "professional", "professional", "personal"]);
  assert.ok(rows.every(row => row.description_format === "plain" && row.development_status === null && row.deployment_status === null));
});

test("partially added columns are guarded and explicit display groups/formats survive", t => {
  const { db } = databaseFixture(t);
  db.exec("ALTER TABLE projects ADD COLUMN display_group TEXT; ALTER TABLE projects ADD COLUMN description_format TEXT; UPDATE projects SET display_group = 'research_other', description_format = 'markdown' WHERE id = 10");
  migrate(db);
  assert.deepEqual(db.prepare("SELECT display_group, description_format FROM projects WHERE id = 10").get(), { display_group: "research_other", description_format: "markdown" });
});

test("migration failure rolls back columns, backfill and version", t => {
  const { db } = databaseFixture(t);
  db.exec("ALTER TABLE projects ADD COLUMN content_key TEXT; UPDATE projects SET content_key = 'duplicate' WHERE id IN (10, 20)");
  const before = snapshot(db);
  assert.throws(() => migrate(db), /UNIQUE/);
  assert.deepEqual(snapshot(db), before);
});

test("content keys are unique when non-null; group deletion detaches skills", t => {
  const { db } = databaseFixture(t);
  migrate(db);
  db.exec("UPDATE projects SET content_key = 'unique-key' WHERE id = 10");
  assert.throws(() => db.exec("UPDATE projects SET content_key = 'unique-key' WHERE id = 20"), /UNIQUE/);
  db.exec("INSERT INTO skill_groups (id, group_key, label) VALUES (1, 'core', '핵심'); UPDATE skills SET group_id = 1 WHERE id = 8; DELETE FROM skill_groups WHERE id = 1");
  assert.equal(db.prepare("SELECT group_id FROM skills WHERE id = 8").get().group_id, null);
});

test("future schema versions are refused without changes", t => {
  const { db } = databaseFixture(t);
  db.pragma(`user_version = ${LATEST_VERSION + 1}`);
  const before = snapshot(db);
  assert.throws(() => migrate(db), /newer/);
  assert.deepEqual(snapshot(db), before);
});
