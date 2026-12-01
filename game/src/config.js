export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1900;
export const TILE_SIZE = 48;
export const DAY_LENGTH_SECONDS = 150;

export const PALETTE = {
  gladeGrass: '#5c6b3b',
  gladeMoss: '#4a5a32',
  amberFern: '#8a6b35',
  ridgeSoil: '#545147',
  fenPeat: '#35483d',
  fenWaterDeep: '#1d363b',
  fenWaterShallow: '#2d4f52',
  pineDark: '#233b28',
  pineMid: '#315135',
  pineLight: '#496e43',
  birchBark: '#ddd3be',
  birchLeaf: '#c89236',
  graniteDark: '#53565a',
  graniteLight: '#7b8084',
  flintGleam: '#aebcc7',
  berryCrimson: '#cc353c',
  hearthCore: '#fff1b5',
  hearthFlame: '#ff8b2b',
  hearthGlow: '#e85d1a',
  nightTint: '#0b1024',
  duskTint: '#362135',
  stormTint: '#1b2b34',
  hudWoodDark: '#241a13',
  hudWoodMid: '#3b2a1d',
  hudBrass: '#c79b52',
  hudBrassBright: '#e8c47a',
  hudParchment: '#f2e4c8',
  hpCrimson: '#c93838',
  hungerAmber: '#d98a2b',
  warmthGold: '#e6b83c',
  staminaSage: '#5da66b',
};

export const ITEM_DEFS = {
  timber:     { id: 'timber',     name: 'Ironpine',   maxStack: 40, edible: false, weapon: false, placeable: false },
  flint:      { id: 'flint',      name: 'Flint',      maxStack: 40, edible: false, weapon: false, placeable: false },
  berries:    { id: 'berries',    name: 'Berries',    maxStack: 20, edible: true,  hunger: 15, hp: 4 },
  raw_meat:   { id: 'raw_meat',   name: 'Raw Meat',   maxStack: 15, edible: true,  hunger: 12, hp: -4 },
  roast_meat: { id: 'roast_meat', name: 'Roast Meat', maxStack: 15, edible: true,  hunger: 46, hp: 26 },
  spear:      { id: 'spear',      name: 'Flint Spear',maxStack: 1,  weapon: true,  damage: 28, reach: 74 },
  torch:      { id: 'torch',      name: 'Pitch Torch',maxStack: 4,  light: 190,    warmth: 10 },
  palisade:   { id: 'palisade',   name: 'Palisade',   maxStack: 12, placeable: true, structure: 'palisade' },
};

export const HOTBAR_ORDER = [
  'spear', 'torch', 'timber', 'flint', 'berries', 'raw_meat', 'roast_meat', 'palisade',
];
