-- Lifetime value per customer. Customers who never ordered are added with 0.
CREATE TABLE customer_ltv AS
SELECT
  customer_id,
  SUM(net_cents) AS lifetime_cents,
  MIN(order_date) AS first_order_date
FROM fct_orders
GROUP BY customer_id;

INSERT INTO customer_ltv (customer_id, lifetime_cents, first_order_date)
SELECT c.customer_id, 0, CAST(c.signed_up_at AS TEXT)
FROM stg_customers c
LEFT JOIN fct_orders f ON f.customer_id = c.customer_id
WHERE f.order_id IS NULL;
