import { expect, it } from "vitest";
import { readModels } from "../src/models";

it("reads the five model files in file-name order", () => {
  expect(readModels().map((f) => f.path)).toEqual([
    "models/customer_ltv.sql",
    "models/daily_revenue.sql",
    "models/fct_orders.sql",
    "models/stg_customers.sql",
    "models/stg_orders.sql",
  ]);
});

it("names no SELECT * in the models", () => {
  for (const { sql } of readModels()) expect(sql).not.toMatch(/select\s+\*/i);
});
