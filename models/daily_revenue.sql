-- Revenue per day and country, for the finance dashboard.
CREATE TABLE daily_revenue AS
SELECT
  f.order_date,
  f.country,
  SUM(f.net_cents) AS revenue_cents,
  COUNT(*) AS orders
FROM fct_orders f
GROUP BY f.order_date, f.country;
