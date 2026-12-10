// A small SQL tokenizer. Every rule is in the README.

export type Token = {
  /** word: an unquoted name or keyword, lower-cased. quoted: a "double-quoted" name, case kept. */
  kind: "word" | "quoted" | "number" | "string" | "symbol";
  value: string;
  /** Index of the token's first character in the SQL. */
  pos: number;
};

/**
 * Splits SQL into tokens, skipping whitespace and `--` comments. Throws
 * "unterminated string at <pos>", "unterminated quoted name at <pos>" or
 * "unexpected character <c> at <pos>".
 */
export function tokenize(sql: string): Token[] {
  // Hint: one loop over the characters with an index; look at the current character (and the
  // next one, for `--`, `<=` and doubled quotes) to decide what kind of token starts here.
  throw new Error("tokenize isn't built yet");
}
