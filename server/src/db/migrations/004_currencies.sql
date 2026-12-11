-- Multi-currency prices. Each product stores its own price per currency (no conversion on display).
-- Exchange rates are only used to check that the prices stay within the allowed tolerance of the USD price.

-- Units of `currency` per 1 USD. USD itself is implied (1).
CREATE TABLE exchange_rates (
  currency    CHAR(3)       PRIMARY KEY,
  per_usd     DECIMAL(14,4) NOT NULL,
  updated_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
-- Starting values only — update them in the admin panel (Exchange rates).
INSERT INTO exchange_rates (currency, per_usd) VALUES ('AMD', 385), ('EUR', 0.87);

CREATE TABLE product_prices (
  product_id  INT UNSIGNED  NOT NULL,
  currency    CHAR(3)       NOT NULL,
  amount      DECIMAL(14,2) NOT NULL,
  PRIMARY KEY (product_id, currency),
  CONSTRAINT fk_product_prices_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
);

-- Existing USD prices move over as they are; AMD/EUR start from the rates above,
-- rounded to 1,000 ֏ / 5 € (well within the $10 tolerance).
INSERT INTO product_prices (product_id, currency, amount) SELECT id, 'USD', price FROM products;
INSERT INTO product_prices (product_id, currency, amount) SELECT id, 'AMD', ROUND(price * 385 / 1000) * 1000 FROM products;
INSERT INTO product_prices (product_id, currency, amount) SELECT id, 'EUR', ROUND(price * 0.87 / 5) * 5 FROM products;

ALTER TABLE products DROP COLUMN price;
