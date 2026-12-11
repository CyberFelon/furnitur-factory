// Fixed lists for customer projects. Keep in sync with client/src/components/admin/projectConfig.js.
export const PROJECT_STATUSES = [
  'new', 'measuring', 'design', 'approved', 'production', 'installation', 'completed', 'cancelled',
];
export const NOTE_KINDS = ['requirement', 'issue'];
export const COLOR_FAMILIES = ['wood', 'solid', 'stone', 'fabric', 'metal'];
// Materials for furniture details (labels in the client locale files: admin.projects.materials.*).
export const MATERIALS = [
  'solid-wood', 'veneer', 'mdf', 'laminate', 'lacquer', 'stone', 'glass', 'metal', 'fabric', 'leather', 'other',
];
// Floor plan kinds. 'room' is the general planner; specialised kitchen / living-room planners come later
// and will be added here (and in client/src/components/planner/planners.js).
export const PLAN_KINDS = ['room'];
