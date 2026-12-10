// Parsing the supported SQL subset into statements. Every rule is in the README.

export type ColumnRef = { table: string; column: string };

export type SelectItem = {
  /** The AS alias, else the column of a bare column reference, else null. */
  name: string | null;
  /** The columns the expression reads, resolved to real tables, sorted, without repeats. */
  refs: ColumnRef[];
};

export type Statement = {
  kind: "create" | "insert";
  target: string;
  /** INSERT's column list, or null when there's none (always null for CREATE). */
  targetColumns: string[] | null;
  items: SelectItem[];
  /** Columns read by JOIN ... ON, WHERE, GROUP BY and HAVING, resolved, sorted, without repeats. */
  filterRefs: ColumnRef[];
  /** The tables in FROM and JOIN, sorted, without repeats. */
  reads: string[];
};

/** Parses every statement in a piece of SQL. Errors are thrown with the README's messages. */
export function parseStatements(sql: string): Statement[] {
  // Hint: tokenize first, then a small recursive-descent parser over the tokens. You don't need a
  // full expression grammar: walk an expression's tokens, track bracket depth, and collect the
  // column references (a name that isn't a keyword or a function name).
  throw new Error("parseStatements isn't built yet");
}
