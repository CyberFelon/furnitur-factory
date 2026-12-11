// Registry of everything that can be placed on a plan. Sizes are defaults in cm (w = width along the wall,
// d = depth away from it); every placed object can be resized. Labels: planner.types.<type> in the locale files.
// Future planners (kitchen, living room) add their own types/categories here and list them in planners.js.
//
// `marker`: drawn as a symbol rather than to scale. `noWallSnap`: never pulled against a wall when placed near one.
//
// Local coordinates of a symbol: centred on (0, 0), width along x, depth along y,
// the BACK of the piece at -y (the side that goes against a wall), the FRONT at +y.

export const OBJECT_TYPES = {
  // Seating
  sofa: { category: 'seating', w: 220, d: 95, symbol: 'sofa' },
  'sofa-corner': { category: 'seating', w: 260, d: 180, symbol: 'sofaCorner' },
  armchair: { category: 'seating', w: 85, d: 85, symbol: 'sofa' },
  chair: { category: 'seating', w: 45, d: 50, symbol: 'chair' },
  // Beds
  'bed-double': { category: 'beds', w: 160, d: 200, symbol: 'bedDouble' },
  'bed-single': { category: 'beds', w: 90, d: 200, symbol: 'bedSingle' },
  nightstand: { category: 'beds', w: 50, d: 40, symbol: 'drawers' },
  // Tables
  'table-rect': { category: 'tables', w: 160, d: 90, symbol: 'table' },
  'table-round': { category: 'tables', w: 110, d: 110, symbol: 'tableRound' },
  'coffee-table': { category: 'tables', w: 110, d: 60, symbol: 'table' },
  desk: { category: 'tables', w: 140, d: 70, symbol: 'desk' },
  // Storage
  wardrobe: { category: 'storage', w: 200, d: 60, symbol: 'wardrobe' },
  dresser: { category: 'storage', w: 120, d: 50, symbol: 'drawers' },
  shelving: { category: 'storage', w: 100, d: 35, symbol: 'shelving' },
  'tv-unit': { category: 'storage', w: 180, d: 45, symbol: 'tvUnit' },
  // Kitchen
  'base-cabinet': { category: 'kitchen', w: 60, d: 60, symbol: 'baseCabinet' },
  'wall-cabinet': { category: 'kitchen', w: 60, d: 35, symbol: 'wallCabinet' },
  fridge: { category: 'kitchen', w: 60, d: 65, symbol: 'fridge' },
  hob: { category: 'kitchen', w: 60, d: 60, symbol: 'hob' },
  'kitchen-sink': { category: 'kitchen', w: 80, d: 60, symbol: 'kitchenSink' },
  dishwasher: { category: 'kitchen', w: 60, d: 60, symbol: 'dishwasher' },
  // Bathroom
  bathtub: { category: 'bathroom', w: 170, d: 75, symbol: 'bathtub' },
  shower: { category: 'bathroom', w: 90, d: 90, symbol: 'shower' },
  toilet: { category: 'bathroom', w: 40, d: 65, symbol: 'toilet' },
  washbasin: { category: 'bathroom', w: 60, d: 45, symbol: 'washbasin' },
  // Generic block (also used for project furniture pieces)
  box: { category: 'other', w: 100, d: 60, symbol: 'box' },

  // Utilities & structure (not to scale where marked `marker`)
  socket: { category: 'utilities', w: 16, d: 16, symbol: 'socket', marker: true },
  switch: { category: 'utilities', w: 16, d: 16, symbol: 'switch', marker: true },
  light: { category: 'utilities', w: 30, d: 30, symbol: 'light', marker: true, noWallSnap: true }, // ceiling light
  radiator: { category: 'utilities', w: 100, d: 10, symbol: 'radiator' },
  'water-pipe': { category: 'utilities', w: 14, d: 14, symbol: 'water', marker: true },
  drain: { category: 'utilities', w: 14, d: 14, symbol: 'drain', marker: true },
  'gas-pipe': { category: 'utilities', w: 14, d: 14, symbol: 'gas', marker: true },
  vent: { category: 'utilities', w: 20, d: 20, symbol: 'vent' },
  column: { category: 'utilities', w: 30, d: 30, symbol: 'column' },
};

export const CATEGORIES = ['seating', 'beds', 'tables', 'storage', 'kitchen', 'bathroom', 'other', 'utilities'];

export const typesIn = (category) => Object.keys(OBJECT_TYPES).filter((t) => OBJECT_TYPES[t].category === category);

export const isUtility = (type) => OBJECT_TYPES[type]?.category === 'utilities';

// Opening defaults (width along the wall, cm).
export const OPENING_TYPES = {
  door: { width: 80 },
  window: { width: 120 },
  opening: { width: 90 },
};
