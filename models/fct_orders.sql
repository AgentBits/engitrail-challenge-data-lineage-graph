-- One row per order, with the customer's country and the amount net of refunds.
CREATE TABLE fct_orders AS
SELECT
  o.order_id,
  o.customer_id,
  c.country,
  o.amount_cents,
  o.order_date,
  CASE WHEN o.status = 'refunded' THEN 0 ELSE o.amount_cents END AS net_cents
FROM stg_orders o
JOIN stg_customers AS c ON c.customer_id = o.customer_id;
