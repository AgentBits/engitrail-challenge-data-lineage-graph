// The team's SQL models, read from models/*.sql. You don't need to change this file.
import { readdirSync, readFileSync } from "node:fs";

/** One SQL file: its path (for error messages) and its text. */
export type SqlFile = { path: string; sql: string };

/** Every .sql file in the folder, as "models/<file>", in code-unit order of file name. */
export function readModels(dir: URL = new URL("../models/", import.meta.url)): SqlFile[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => ({ path: `models/${f}`, sql: readFileSync(new URL(f, dir), "utf8") }));
}
