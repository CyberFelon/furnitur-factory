import { CATEGORIES } from './catalog.js';

// Planner kinds. Each kind decides which palette categories (and later, which extra tools) the editor shows.
// Keep the available kinds in sync with PLAN_KINDS in server/src/projects.js.
//
// To add the kitchen planner later: set available: true, add kitchen-specific types to catalog.js
// (cabinet runs, worktops, appliances with standard widths…) and any extra tools, and add 'kitchen' to PLAN_KINDS.
export const PLANNERS = {
  room: { available: true, categories: CATEGORIES },
  kitchen: { available: false, categories: ['kitchen', 'utilities'] },
  living: { available: false, categories: ['seating', 'tables', 'storage', 'utilities'] },
};

export const PLAN_KINDS = Object.keys(PLANNERS);
