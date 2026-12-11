-- Customer projects: admins collect everything about one customer's order in one place.

-- Color / finish catalog (placeholder entries come from seed-data.js until the real catalog arrives).
CREATE TABLE colors (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(32)  NOT NULL UNIQUE,    -- supplier / catalog code, e.g. WD-101
  hex         CHAR(7)      NOT NULL,           -- swatch color, e.g. #C8A165
  family      VARCHAR(32)  NOT NULL,           -- wood, solid, stone, fabric, metal
  sort_order  INT          NOT NULL DEFAULT 0,
  is_active   BOOLEAN      NOT NULL DEFAULT TRUE -- hidden from the picker when false
);

CREATE TABLE color_translations (
  color_id  INT UNSIGNED NOT NULL,
  locale    VARCHAR(8)   NOT NULL,
  name      VARCHAR(100) NOT NULL,
  PRIMARY KEY (color_id, locale),
  CONSTRAINT fk_color_translations_color FOREIGN KEY (color_id) REFERENCES colors (id) ON DELETE CASCADE
);

CREATE TABLE projects (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title           VARCHAR(200) NOT NULL,
  status          VARCHAR(20)  NOT NULL DEFAULT 'new',
  client_name     VARCHAR(200) NOT NULL,
  client_phone    VARCHAR(50)  NULL,
  client_email    VARCHAR(200) NULL,
  client_address  VARCHAR(300) NULL,
  client_notes    TEXT         NULL,
  created_by      INT UNSIGNED NULL,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_projects_admin FOREIGN KEY (created_by) REFERENCES admins (id) ON DELETE SET NULL,
  INDEX idx_projects_status (status)
);

-- Photos of the customer's home. Files live in server/private-uploads/projects/ (not public).
CREATE TABLE project_photos (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id  INT UNSIGNED NOT NULL,
  filename    VARCHAR(255) NOT NULL,
  caption     VARCHAR(300) NULL,
  sort_order  INT          NOT NULL DEFAULT 0,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_project_photos_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
);

-- Pieces of furniture to build, with measured dimensions in centimetres.
CREATE TABLE project_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id  INT UNSIGNED  NOT NULL,
  name        VARCHAR(200)  NOT NULL,
  width_cm    DECIMAL(8,1)  NULL,
  height_cm   DECIMAL(8,1)  NULL,
  depth_cm    DECIMAL(8,1)  NULL,
  quantity    INT UNSIGNED  NOT NULL DEFAULT 1,
  color_id    INT UNSIGNED  NULL,
  notes       TEXT          NULL,
  sort_order  INT           NOT NULL DEFAULT 0,
  CONSTRAINT fk_project_items_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_project_items_color FOREIGN KEY (color_id) REFERENCES colors (id)
);

-- Client requirements and issues found during planning, as checklists.
CREATE TABLE project_notes (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id  INT UNSIGNED NOT NULL,
  kind        VARCHAR(20)  NOT NULL,           -- 'requirement' or 'issue'
  text        TEXT         NOT NULL,
  is_done     BOOLEAN      NOT NULL DEFAULT FALSE, -- requirement covered / issue resolved
  created_by  INT UNSIGNED NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_project_notes_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_project_notes_admin FOREIGN KEY (created_by) REFERENCES admins (id) ON DELETE SET NULL
);
