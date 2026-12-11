-- Details of a furniture piece (e.g. "Table top", "Legs", "Drawer fronts") with the preferred
-- material and color, and an optional reference picture (private, like project photos).
CREATE TABLE project_item_details (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  item_id         INT UNSIGNED NOT NULL,
  name            VARCHAR(200) NOT NULL,
  material        VARCHAR(20)  NULL,   -- one of MATERIALS in src/projects.js
  material_note   VARCHAR(200) NULL,   -- specifics, e.g. "solid oak, 40 mm"
  color_id        INT UNSIGNED NULL,
  notes           TEXT         NULL,
  photo_filename  VARCHAR(255) NULL,   -- file in server/private-uploads/projects/
  sort_order      INT          NOT NULL DEFAULT 0,
  CONSTRAINT fk_item_details_item FOREIGN KEY (item_id) REFERENCES project_items (id) ON DELETE CASCADE,
  CONSTRAINT fk_item_details_color FOREIGN KEY (color_id) REFERENCES colors (id)
);
