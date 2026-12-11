-- Floor plans drawn in the admin planner, several per project (e.g. "Kitchen", "Whole apartment").
-- The drawing is a JSON document (rooms, walls, openings, furniture, fixtures, dimensions, notes) in centimetres;
-- its format is described in client/src/components/planner/planDoc.js.
CREATE TABLE floor_plans (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id  INT UNSIGNED NOT NULL,
  name        VARCHAR(200) NOT NULL,
  kind        VARCHAR(20)  NOT NULL DEFAULT 'room', -- 'room' now; 'kitchen' / 'living' planners later
  data        LONGTEXT     NOT NULL CHECK (JSON_VALID(data)),
  version     INT UNSIGNED NOT NULL DEFAULT 1,       -- bumped on every save; stale saves are rejected
  created_by  INT UNSIGNED NULL,
  updated_by  INT UNSIGNED NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_floor_plans_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_floor_plans_created_by FOREIGN KEY (created_by) REFERENCES admins (id) ON DELETE SET NULL,
  CONSTRAINT fk_floor_plans_updated_by FOREIGN KEY (updated_by) REFERENCES admins (id) ON DELETE SET NULL
);
