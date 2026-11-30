import { closeSync, openSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import Database from "better-sqlite3";

/** Reserve destination exclusively before SQLite opens it; never overwrite. */
export async function backupDatabase(source, destination) {
  const db = new Database(source, { readonly: true, fileMustExist: true });
  let reserved = false;
  try {
    closeSync(openSync(destination, "wx", 0o600));
    reserved = true;
    await db.backup(destination);
  } catch (error) {
    if (reserved) rmSync(destination, { force: true });
    throw error;
  } finally {
    db.close();
  }
}

export function parseOptions(args, valueFlags, booleanFlags = []) {
  const options = {};
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (Object.hasOwn(options, flag)) throw new Error("Duplicate option.");
    if (booleanFlags.includes(flag)) options[flag] = true;
    else if (valueFlags.includes(flag) && args[i + 1] && !args[i + 1].startsWith("--")) options[flag] = args[++i];
    else throw new Error("Unknown option or missing option value.");
  }
  return options;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const options = parseOptions(process.argv.slice(2), ["--db", "--out"]);
    if (!options["--db"] || !options["--out"]) throw new Error("Usage: node scripts/db-backup.mjs --db <source> --out <new-file>");
    await backupDatabase(options["--db"], options["--out"]);
    console.log("Backup completed (consistent SQLite snapshot).");
  } catch {
    console.error("Backup failed: use --db <existing-file> --out <new-file>; destination must not exist and its directory must be writable.");
    process.exitCode = 1;
  }
}
