import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";

// schema.sql intentionally remains the pre-renewal schema. No personal content.
export const oldSchema = readFileSync(new URL("../../app/db/schema.sql", import.meta.url), "utf8");
export const fixture = JSON.parse(readFileSync(new URL("./portfolio-content.json", import.meta.url), "utf8"));
export function databaseFixture(t, { seed = true, wal = false } = {}) {
  const directory = mkdtempSync(join(tmpdir(), "portfolio-test-"));
  const path = join(directory, "test.sqlite");
  const db = new Database(path);
  if (wal) db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(oldSchema);
  if (seed) {
    const project = db.prepare("INSERT INTO projects (id, title, description, long_description, tech_stack, image_url, github_url, demo_url, category, featured, created_at) VALUES (?, ?, 'Original description', 'Original body', '[\"Legacy Tech\"]', '/old.png', 'https://example.com/code', 'https://example.com/demo', ?, ?, '2020-01-01')");
    project.run(10, "Original Project", "personal", 1);
    project.run(20, "Archived Sample", "personal", 0);
    project.run(30, "Work Sample", "work", 1);
    project.run(40, "Client Sample", "client", 1);
    project.run(50, "Other Sample", "custom", 1);
    db.exec(`INSERT INTO experiences (id, company_name, position, description, start_date) VALUES (5, 'Example Studio', 'Developer', 'Legacy\nwork', '2020-01');
      INSERT INTO skills (id, name, category, icon_name, proficiency) VALUES (8, 'Legacy Query', 'frontend', 'original-icon', 4), (9, 'Unlisted Skill', 'custom', NULL, 2);
      INSERT INTO personal_info (key, value) VALUES ('name', 'Sample Owner'), ('title', 'Original role'), ('email', 'sample@example.invalid');`);
    db.prepare("INSERT INTO profile_image (id, mime, data, version) VALUES (1, 'image/png', ?, 7)").run(Buffer.from([0, 255, 17, 42]));
  }
  t.after(() => { if (db.open) db.close(); rmSync(directory, { recursive: true, force: true }); });
  return { db, path, directory };
}
export function snapshot(db) {
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all();
  return {
    version: db.pragma("user_version", { simple: true }),
    schema: db.prepare("SELECT * FROM sqlite_master ORDER BY name").all(),
    rows: Object.fromEntries(tables.map(({ name }) => [name, db.prepare(`SELECT * FROM "${name}" ORDER BY rowid`).all()])),
  };
}
