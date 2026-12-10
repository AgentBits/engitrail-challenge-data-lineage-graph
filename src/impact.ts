// Cycles, build order and the impact of dropping a column. Every rule is in the README.
import type { Lineage } from "./lineage.ts";

export type Impact = {
  /** Every table with a broken column, in build order. */
  tables: string[];
  /** Every broken column as "table.column", grouped by table in build order, then table order. */
  columns: string[];
};

/**
 * Every group of tables that depend on each other in a loop (a strongly connected component of
 * two or more tables, or one table that reads itself). Each group sorted; groups by first name.
 */
export function findCycles(lineage: Lineage): string[][] {
  throw new Error("findCycles isn't built yet");
}

/**
 * Every table, upstream first: a table comes after every table it reads; among the tables that
 * are ready, the smallest name first. Throws "lineage has a cycle: <tables>" for a cycle.
 */
export function buildOrder(lineage: Lineage): string[] {
  throw new Error("buildOrder isn't built yet");
}

/**
 * Every downstream table and column that breaks if `table.column` is dropped. Throws
 * "unknown table <t>", "unknown column <t>.<c>" or "lineage has a cycle: <tables>".
 */
export function impactOfDrop(lineage: Lineage, table: string, column: string): Impact {
  throw new Error("impactOfDrop isn't built yet");
}
