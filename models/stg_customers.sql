-- Clean the raw customers.
CREATE TABLE stg_customers AS
SELECT
  id AS customer_id,
  LOWER(TRIM(email)) AS email,
  country,
  created_at AS signed_up_at
FROM raw_customers;
