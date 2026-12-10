import { expect, it } from "vitest";
import { buildOrder, impactOfDrop } from "../../../src/impact";
import { buildLineage } from "../../../src/lineage";
import { readModels } from "../../../src/models";
import { tokenize } from "../../../src/tokenize";

it("tokenize splits SQL into words, names, numbers, strings and symbols", () => {
  expect(tokenize(`SELECT "Net", o.x <> 'it''s' -- note\n, 2.5`)).toEqual([
    { kind: "word", value: "select", pos: 0 },
    { kind: "quoted", value: "Net", pos: 7 },
    { kind: "symbol", value: ",", pos: 12 },
    { kind: "word", value: "o", pos: 14 },
    { kind: "symbol", value: ".", pos: 15 },
    { kind: "word", value: "x", pos: 16 },
    { kind: "symbol", value: "<>", pos: 18 },
    { kind: "string", value: "it's", pos: 21 },
    { kind: "symbol", value: ",", pos: 37 },
    { kind: "number", value: "2.5", pos: 39 },
  ]);
});

it("buildLineage finds the sources, the derived tables and the build order", () => {
  const lineage = buildLineage(readModels());
  expect(lineage.tables.map((t) => [t.name, t.kind, t.readsFrom])).toEqual([
    ["customer_ltv", "derived", ["fct_orders", "stg_customers"]],
    ["daily_revenue", "derived", ["fct_orders"]],
    ["fct_orders", "derived", ["stg_customers", "stg_orders"]],
    ["raw_customers", "source", []],
    ["raw_orders", "source", []],
    ["stg_customers", "derived", ["raw_customers"]],
    ["stg_orders", "derived", ["raw_orders"]],
  ]);
  expect(lineage.tables.find((t) => t.name === "raw_customers")!.columns).toEqual([
    "country",
    "created_at",
    "email",
    "id",
  ]);
  expect(buildOrder(lineage)).toEqual([
    "raw_customers",
    "raw_orders",
    "stg_customers",
    "stg_orders",
    "fct_orders",
    "customer_ltv",
    "daily_revenue",
  ]);
});

it("impactOfDrop follows a dropped column through values and grouping", () => {
  const lineage = buildLineage(readModels());
  expect(impactOfDrop(lineage, "raw_customers", "email")).toEqual({
    tables: ["stg_customers"],
    columns: ["stg_customers.email"],
  });
  expect(impactOfDrop(lineage, "raw_customers", "country")).toEqual({
    tables: ["stg_customers", "fct_orders", "daily_revenue"],
    columns: [
      "stg_customers.country",
      "fct_orders.country",
      "daily_revenue.order_date",
      "daily_revenue.country",
      "daily_revenue.revenue_cents",
      "daily_revenue.orders",
    ],
  });
});
