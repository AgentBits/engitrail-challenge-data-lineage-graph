# EngiTrail data challenge: Lineage graph

A practice challenge from the [EngiTrail](https://engitrail.com) data track. Level: **Advanced**.
Interview type: **coding**.

## The problem

A shop's analytics team keeps its warehouse models as plain SQL files in `models/`. Last month
someone dropped `raw_customers.country` because "nothing uses it", and the finance dashboard broke
three tables downstream. Nobody could say in advance what depended on what. The team wants a tool
that reads the SQL files and answers: which tables and columns does each table come from, are there
loops, and what breaks if I drop this column?

`readModels()` (`src/models.ts`) returns the files as `{ path, sql }`. Build, without any SQL
parser package:

| Module            | What you build                                                                          |
| ----------------- | --------------------------------------------------------------------------------------- |
| `src/tokenize.ts` | `tokenize(sql)`                                                                         |
| `src/parse.ts`    | `parseStatements(sql)`                                                                  |
| `src/lineage.ts`  | `buildLineage(files)`                                                                   |
| `src/impact.ts`   | `findCycles(lineage)`, `buildOrder(lineage)` and `impactOfDrop(lineage, table, column)` |

### The SQL subset

Only this subset is supported; anything else is an error, never a silent guess.

- Statements: `CREATE TABLE <name> AS <select>` and `INSERT INTO <name> [(<col>, ...)] <select>`,
  separated by `;` (empty statements are fine; the last `;` is optional).
- `<select>`: `SELECT [DISTINCT | ALL] <items> FROM <table> <joins> [WHERE <expr>]
[GROUP BY <expr>, ...] [HAVING <expr>]`.
- `<table>`: a name with an optional alias, with or without `AS` (`FROM orders o`,
  `FROM orders AS o`). A table with an alias is referred to by its alias only; two tables with the
  same alias (or the same name and no alias) throw `duplicate table alias <alias>`.
- Joins: `JOIN`, `INNER JOIN`, `LEFT|RIGHT|FULL [OUTER] JOIN` (each needs `ON <expr>`) and
  `CROSS JOIN` (no `ON`).
- Items: `<expr> [AS <alias>]`. Aliases need `AS`: two operands in a row (`amount total`,
  `COUNT(*) n`) throw `aliases need AS: <value> at <pos>`, so a missing comma isn't mistaken for an
  alias.
- Expressions: column references (`col` or `alias.col`), numbers, strings, operators, brackets,
  function calls (`SUM(x)`, `COUNT(*)`, `CAST(x AS TEXT)`: the type after `AS` inside an
  expression isn't a column), `CASE ... END`, and the keywords `case when then else end and or not
is null in like between true false distinct exists escape current_date current_time
current_timestamp`, which are never columns. A name followed by `(` is a function, never a column.
- **Not supported**, with these errors:
  - `SELECT *` or `t.*` (`COUNT(*)` is fine): `SELECT * isn't supported: column lineage needs every
column named`. With `*`, which columns flow where depends on the live schema, which the files
    don't show, so the lineage would be a guess.
  - `WITH`: `WITH (CTEs) isn't supported`.
  - a subquery, `(SELECT ...` anywhere: `subqueries aren't supported`.
  - `UNION`, `EXCEPT`, `INTERSECT`: `UNION isn't supported` (the word in capitals).
  - `ORDER BY` and `LIMIT`: `ORDER BY isn't supported`, `LIMIT isn't supported`.
  - a SELECT without `FROM`: `SELECT needs FROM`.
  - anything else out of place: `unexpected <token value> at <pos>`, or
    `unexpected end of SQL`.

### Tokenizing

`tokenize(sql)` returns `{ kind, value, pos }` tokens (`pos` is the index of the token's first
character) and skips whitespace and `--` comments to the end of the line:

- `word`: a letter or `_`, then letters, digits or `_`; the value is lower-cased (SQL names and
  keywords aren't case-sensitive).
- `quoted`: a `"double-quoted"` name; the value keeps its case, and `""` inside is one `"`.
- `number`: digits, optionally `.` and more digits.
- `string`: a `'single-quoted'` string; the value is the text inside, with `''` as one `'`.
- `symbol`: `<=`, `>=`, `<>`, `!=`, `||` (checked first), or one of `( ) , . ; * + - / % = < >`.
- Errors: `unterminated string at <pos>`, `unterminated quoted name at <pos>` (the opening
  quote's position), `unexpected character <c> at <pos>`.

### Parsing

`parseStatements(sql)` returns one `Statement` per statement: `kind`, `target`, `targetColumns`
(INSERT's list or null), `items`, `filterRefs` and `reads` (the tables in FROM and JOIN, sorted,
without repeats).

- Each column reference resolves to a real table: `alias.col` through the alias (unknown alias:
  `unknown table alias <alias>`); a bare `col` belongs to the only table in FROM, and with joins it
  throws `column <col> must be qualified when the query joins tables`.
- Each item has `refs` (the columns its expression reads) and a `name`: its `AS` alias, else the
  column of an item that is just one column reference (`o.customer_id` is named `customer_id`),
  else null.
- `filterRefs` are the columns read by `ON`, `WHERE`, `GROUP BY` and `HAVING`.
- Every list of refs is resolved, without repeats, and sorted by table, then column.
- In `CREATE TABLE`, every item needs a name (`select item <n> needs a name: add AS <name>`,
  counting from 1) and names must differ (`duplicate column <name> in <table>`).

### Lineage

`buildLineage(files)` reads the files in code-unit order of `path` and throws `duplicate file
<path>` for a repeated path. An error inside a file is thrown as `<path>: <message>`.

- A table is **derived** if a statement writes it, else it's a **source**. A table may be created
  only once: `table <t> is created twice (<first path>, <second path>)`.
- **Target columns:** CREATE's item names. An INSERT with a column list uses the list (no repeats:
  `duplicate column <c> in <t>`; the list and the items must have the same count:
  `INSERT INTO <t> lists <n> columns but selects <m>`; if the table is created in the files, each
  listed column must be one of its columns: `unknown column <t>.<c>`). An INSERT without a list
  maps its items by position onto the created table's columns (`INSERT INTO <t> selects <m> columns
but <t> has <n>`), even if the CREATE is in a later file; if the table isn't created anywhere it
  throws `INSERT INTO <t> needs a column list (<t> isn't created in these files)`.
- Every reference to a derived table's column must be one of its columns: `unknown column
<t>.<c>`. (All these errors carry the `<path>: ` of the statement.)
- `tables`: every table, sorted by name, as `{ name, kind, columns, readsFrom }`. A derived table's
  columns are its CREATE's, or for a table that's only inserted into, the listed columns in order of
  first appearance. A source's columns are the ones the SQL reads, sorted. `readsFrom` is every
  table its statements read, sorted (empty for a source).
- `edges`: for each statement and each target column `to`, a `value` edge from every column in that
  item's expression, and a `filter` edge from every column in the statement's `filterRefs`. A
  column used in a join, filter or grouping changes which rows exist, so every column of that
  statement depends on it. Each distinct `{ from, to, kind }` appears once, sorted by `to.table`,
  `to.column`, `from.table`, `from.column`, then `kind`.

### Cycles, build order and impact

The table graph has an arrow from each table to every table that reads it.

- `findCycles(lineage)`: every group of tables in a loop (a strongly connected component with two
  or more tables, or one table that reads itself, as `INSERT INTO t SELECT ... FROM t` does). Each
  group is sorted; groups are sorted by their first name. No loops: `[]`.
- `buildOrder(lineage)`: every table, each one after every table it reads; when several are ready,
  the smallest name goes first. With a loop it throws `lineage has a cycle: <first group, joined by
", ">`.
- `impactOfDrop(lineage, table, column)` throws `unknown table <t>`, `unknown column <t>.<c>`
  (a source's known columns are the ones the SQL reads, so a typo doesn't look safe) or the cycle
  error. Otherwise a column **breaks** when any edge, `value` or `filter`, comes into it from the
  dropped column or from a broken column. It returns `{ tables, columns }`: the tables with a broken
  column in build order, and the broken columns as `"table.column"`, grouped by table in build
  order and, within a table, in the order of the table's `columns`. The dropped column itself isn't
  listed.

## Constraints

- Work in `src/tokenize.ts`, `src/parse.ts`, `src/lineage.ts` and `src/impact.ts`. Don't change
  `src/models.ts`, the models, or the exported names and types.
- No SQL parser or any other package: a small tokenizer and parser of your own, in plain TypeScript
  and Node.
- Reject what isn't in the subset with the stated error, never a silent guess; `SELECT *` is always
  rejected.
- Output is deterministic: the stated orders, whatever the order of the files.
- Don't write answers in for particular tables: EngiTrail checks the rules with other SQL.

## Done means

- The tokenizer handles names, quoted names, numbers, strings, symbols and comments, with the
  stated errors.
- Statements parse into items, names, refs, filter refs and reads, resolving aliases, and every
  unsupported feature is rejected with its message.
- The lineage lists every table and edge as stated, including INSERTs with and without column
  lists, and catches every stated error.
- Cycles are found, the build order is deterministic, and the impact of a drop follows value and
  filter edges transitively, in the stated order.
- The starter tests and the template's own tests pass, and `npm run typecheck` is clean.

## Getting started

New to this? You need [Node.js](https://nodejs.org) 22.18 or newer. Then:

```sh
npm ci
npm test            # the starter tests fail until you build the lineage tool
npm run typecheck
```

1. On GitHub, click **Use this template** to make your own copy of this repository.
2. In EngiTrail, open the challenge and connect your copy.
3. Plan your approach on the challenge's Plan board, then build it on the branch EngiTrail
   creates and open a pull request.

When you submit, EngiTrail runs these tests plus extra checks of the same rules on the commit you
submit. Their code isn't shown, so build to the rules above rather than to the tests.
