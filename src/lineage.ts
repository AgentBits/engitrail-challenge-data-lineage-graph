// Table- and column-level lineage from a folder of SQL files. Every rule is in the README.
import type { SqlFile } from "./models.ts";
import type { ColumnRef } from "./parse.ts";

export type Edge = { from: ColumnRef; to: ColumnRef; kind: "value" | "filter" };

export type TableInfo = {
  name: string;
  kind: "source" | "derived";
  /** derived: in the order they're created or first inserted; source: the columns read, sorted. */
  columns: string[];
  /** The tables its statements read, sorted (empty for a source). */
  readsFrom: string[];
};

export type Lineage = {
  /** Every table, sorted by name. */
  tables: TableInfo[];
  /** Every edge once, sorted by to.table, to.column, from.table, from.column, then kind. */
  edges: Edge[];
};

/**
 * Parses every file (in code-unit order of path) and builds the lineage. Errors from one file are
 * thrown as "<path>: <message>".
 */
export function buildLineage(files: SqlFile[]): Lineage {
  throw new Error("buildLineage isn't built yet");
}
