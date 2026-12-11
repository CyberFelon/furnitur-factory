-- Translatable text moves out of the base tables into *_translations tables, one row per locale.
-- Supported locales are listed in server/src/i18n/index.js; 'en' is the fallback and should always exist.

CREATE TABLE room_translations (
  room_id  INT UNSIGNED NOT NULL,
  locale   VARCHAR(8)   NOT NULL,
  name     VARCHAR(100) NOT NULL,
  PRIMARY KEY (room_id, locale),
  CONSTRAINT fk_room_translations_room FOREIGN KEY (room_id) REFERENCES rooms (id) ON DELETE CASCADE
);

CREATE TABLE furniture_type_translations (
  type_id  INT UNSIGNED NOT NULL,
  locale   VARCHAR(8)   NOT NULL,
  name     VARCHAR(100) NOT NULL,
  PRIMARY KEY (type_id, locale),
  CONSTRAINT fk_furniture_type_translations_type FOREIGN KEY (type_id) REFERENCES furniture_types (id) ON DELETE CASCADE
);

CREATE TABLE product_translations (
  product_id   INT UNSIGNED NOT NULL,
  locale       VARCHAR(8)   NOT NULL,
  name         VARCHAR(200) NOT NULL,
  material     VARCHAR(200) NULL,
  description  TEXT         NULL,
  PRIMARY KEY (product_id, locale),
  CONSTRAINT fk_product_translations_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
);

-- Keep existing text as the English translation before dropping the old columns.
INSERT INTO room_translations (room_id, locale, name) SELECT id, 'en', name FROM rooms;
INSERT INTO furniture_type_translations (type_id, locale, name) SELECT id, 'en', name FROM furniture_types;
INSERT INTO product_translations (product_id, locale, name, material, description)
  SELECT id, 'en', name, material, description FROM products;

ALTER TABLE rooms DROP COLUMN name;
ALTER TABLE furniture_types DROP COLUMN name;
ALTER TABLE products DROP COLUMN name, DROP COLUMN material, DROP COLUMN description;

-- Remember which language the customer wrote in, so staff can reply in it.
ALTER TABLE inquiries ADD COLUMN locale VARCHAR(8) NOT NULL DEFAULT 'en' AFTER message;
