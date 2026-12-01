// Cinderfen - everything the rest of the game reads its numbers and colours from.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1900;
export const TILE_SIZE = 48;
export const DAY_LENGTH_SECONDS = 150;

// Where the player wakes up: the middle of the world, on the old camp clearing.
export const CAMP_X = WORLD_WIDTH / 2;
export const CAMP_Y = WORLD_HEIGHT / 2;

// Nordic-autumnal bog-woodland, wet and warm at once.
export const PALETTE = {
  peat: '#141210',
  wood: '#4a3a28',
  brass: '#c79b52',
  brassLight: '#e8c47a',
  parchment: '#f1e3c4',
  health: '#c93838',
  hunger: '#d98a2b',
  warmth: '#e6b83c',
  ink: '#1b1512',
};

// What the world is made of, and what it gives when harvested.
export const ITEM_DEFS = {
  spear: { name: 'Flint Spear', kind: 'tool' },
  torch: { name: 'Pitch Torch', kind: 'tool' },
  timber: { name: 'Ironpine', kind: 'material' },
  flint: { name: 'Flint', kind: 'material' },
  berries: { name: 'Brambleberries', kind: 'food', hunger: 18, health: 0 },
  raw_meat: { name: 'Raw Meat', kind: 'food', hunger: 12, health: -4 },
  roast_meat: { name: 'Roast Meat', kind: 'food', hunger: 46, health: 26 },
  palisade: { name: 'Timber Palisade', kind: 'buildable' },
};

// The hotbar never changes order, so muscle memory survives the night.
export const HOTBAR_ORDER = ['spear', 'torch', 'timber', 'flint', 'berries', 'raw_meat', 'roast_meat', 'palisade'];

// What can be chopped or dug out of the ground.
export const NODE_DEFS = {
  ironpine: { name: 'Ironpine', gives: 'timber', yield: [2, 4], hits: 3, radius: 16 },
  birch: { name: 'Birch', gives: 'timber', yield: [1, 2], hits: 2, radius: 13 },
  berrybush: { name: 'Brambleberry Bush', gives: 'berries', yield: [2, 3], hits: 1, radius: 12 },
  flintcrag: { name: 'Flintcrag', gives: 'flint', yield: [2, 4], hits: 4, radius: 18 },
};
