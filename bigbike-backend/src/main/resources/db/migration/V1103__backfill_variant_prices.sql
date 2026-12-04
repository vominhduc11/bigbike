-- PRODUCT_RULE_013/023: preserve the entire price pair formerly inherited by each choice.
UPDATE product_variants AS choice
SET retail_price = product.retail_price,
    sale_price = product.sale_price
FROM products AS product
WHERE choice.product_id = product.id
  AND choice.retail_price IS NULL
  AND product.retail_price > 0;
