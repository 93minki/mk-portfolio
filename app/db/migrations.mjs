export const LATEST_VERSION = 1;

function addColumns(db, table, definitions) {
  const existing = new Set(db.pragma(`table_info(${table})`).map(column => column.name));
  for (const [name, definition] of Object.entries(definitions)) {
    if (!existing.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);
  }
}

/** Additive migrations, also safe inside the content tool's outer transaction. */
export function migrate(db) {
  const version = db.pragma("user_version", { simple: true });
  if (version > LATEST_VERSION) throw new Error("Database schema is newer than this application.");
  if (version < 1) {
    db.transaction(() => {
      addColumns(db, "projects", {
        content_key: "TEXT", subtitle: "TEXT", started_at: "TEXT", ended_at: "TEXT",
        period_label: "TEXT", role: "TEXT", development_status: "TEXT", deployment_status: "TEXT",
        status_label: "TEXT", display_group: "TEXT", description_format: "TEXT DEFAULT 'plain'",
        dev_tools: "TEXT", demo_label: "TEXT", diagrams: "TEXT",
      });
      db.exec(`
        CREATE UNIQUE INDEX IF NOT EXISTS projects_content_key_unique
          ON projects(content_key) WHERE content_key IS NOT NULL;
        UPDATE projects SET display_group = CASE
          WHEN featured = 1 AND category IN ('work', 'client') THEN 'professional'
          WHEN featured = 1 THEN 'personal' ELSE 'hidden' END
          WHERE display_group IS NULL;
        UPDATE projects SET description_format = 'plain' WHERE description_format IS NULL;
      `);
      addColumns(db, "experiences", {
        summary: "TEXT", work_groups: "TEXT", achievements: "TEXT", tech_tags: "TEXT",
      });
      db.exec(`CREATE TABLE IF NOT EXISTS skill_groups (
        id INTEGER PRIMARY KEY,
        group_key TEXT UNIQUE NOT NULL,
        label TEXT NOT NULL,
        description TEXT,
        tier TEXT NOT NULL DEFAULT 'core',
        order_index INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);
      addColumns(db, "skills", { group_id: "INTEGER REFERENCES skill_groups(id) ON DELETE SET NULL" });
      db.pragma("user_version = 1");
    }).immediate();
  }
  return LATEST_VERSION;
}
