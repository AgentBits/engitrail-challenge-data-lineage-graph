-- Clean the raw orders: rename, keep the date only, and drop test orders.
CREATE TABLE stg_orders AS
SELECT
  o.id AS order_id,
  o.customer_id,
  o.amount_cents,
  o.status,
  DATE(o.created_at) AS order_date
FROM raw_orders AS o
WHERE o.status <> 'test';
