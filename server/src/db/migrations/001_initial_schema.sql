CREATE TABLE rooms (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug        VARCHAR(64)  NOT NULL UNIQUE,
  name        VARCHAR(100) NOT NULL,
  icon        VARCHAR(16)  NULL,
  sort_order  INT          NOT NULL DEFAULT 0
);

CREATE TABLE furniture_types (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug        VARCHAR(64)  NOT NULL UNIQUE,
  name        VARCHAR(100) NOT NULL,
  icon        VARCHAR(16)  NULL,
  sort_order  INT          NOT NULL DEFAULT 0
);

CREATE TABLE products (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug         VARCHAR(128)  NOT NULL UNIQUE,
  name         VARCHAR(200)  NOT NULL,
  type_id      INT UNSIGNED  NOT NULL,
  price        DECIMAL(10,2) NOT NULL,
  material     VARCHAR(200)  NULL,
  description  TEXT          NULL,
  created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_type FOREIGN KEY (type_id) REFERENCES furniture_types (id)
);

-- A product can fit several rooms (e.g. a wardrobe for bedroom, guest room and hallway).
CREATE TABLE product_rooms (
  product_id  INT UNSIGNED NOT NULL,
  room_id     INT UNSIGNED NOT NULL,
  PRIMARY KEY (product_id, room_id),
  CONSTRAINT fk_product_rooms_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
  CONSTRAINT fk_product_rooms_room    FOREIGN KEY (room_id)    REFERENCES rooms (id)    ON DELETE CASCADE
);

CREATE TABLE inquiries (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(200) NOT NULL,
  email       VARCHAR(200) NOT NULL,
  phone       VARCHAR(50)  NULL,
  message     TEXT         NOT NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
