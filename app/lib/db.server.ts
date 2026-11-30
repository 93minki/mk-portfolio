import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import SqliteDatabase from "better-sqlite3";
import schema from "~/db/schema.sql?raw";
import { migrate } from "~/db/migrations.mjs";
import { env } from "~/lib/env.server";

const globalDb = globalThis as typeof globalThis & { portfolioDb?: SqliteDatabase.Database };

function openDatabase() {
  mkdirSync(dirname(env.DATABASE_PATH), { recursive: true });
  const database = new SqliteDatabase(env.DATABASE_PATH);
  database.pragma("journal_mode = WAL");
  database.pragma("foreign_keys = ON");
  database.exec(schema);
  migrate(database);
  return database;
}

export const db = globalDb.portfolioDb ?? openDatabase();
if (env.NODE_ENV !== "production") globalDb.portfolioDb = db;
