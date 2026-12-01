// Cinderfen - the crafting ledger: six recipes, each spending one thing to save another.
import { consumeIngredients, countItem } from './inventory.js';
import { isNearActiveHearth } from './building.js';

export const RECIPES = [
  {
    id: 'hearthfire',
    name: 'Hearthfire',
    gives: 'structure:hearthfire',
    cost: { timber: 4, flint: 2 },
    why: 'Warmth, light, and the Stalkers will not cross it.',
  },
  {
    id: 'palisade',
    name: 'Timber Palisade',
    gives: 'item:palisade',
    givesCount: 2,
    cost: { timber: 3 },
    why: 'Blocks beasts and spikes whatever bites it.',
  },
  {
    id: 'brazier',
    name: 'Flint Brazier',
    gives: 'structure:brazier',
    cost: { timber: 2, flint: 3 },
    why: 'A second light for the perimeter at night.',
  },
  {
    id: 'shelter',
    name: 'Tarp Lean-To',
    gives: 'structure:shelter',
    cost: { timber: 5, flint: 2 },
    why: 'Keeps the rain and the cold off anyone under it.',
  },
  {
    id: 'torch',
    name: 'Pitch Torch',
    gives: 'item:torch',
    givesCount: 1,
    cost: { timber: 2, flint: 1 },
    why: 'Light and heat you can carry away from the fire.',
  },
  {
    id: 'roast_meat',
    name: 'Roast Meat',
    gives: 'item:roast_meat',
    givesCount: 1,
    cost: { raw_meat: 1 },
    needsHearth: true,
    why: 'Far more food, and it heals. Raw meat does not.',
  },
];

// A recipe is craftable when its ingredients are in the hotbar, and any place it needs is near.
export function canCraftRecipe(recipe, inv, structures, player) {
  for (const [itemId, amount] of Object.entries(recipe.cost)) {
    if (countItem(inv, itemId) < amount) return false;
  }
  if (recipe.needsHearth && !isNearActiveHearth(structures, player.x, player.y, 145)) return false;
  return true;
}

export function missingIngredients(recipe, inv) {
  return Object.entries(recipe.cost)
    .filter(([itemId, amount]) => countItem(inv, itemId) < amount)
    .map(([itemId]) => itemId);
}

// Spend the ingredients. Placing the result is the caller's job.
export function craftRecipe(recipe, inv, structures, player) {
  if (!canCraftRecipe(recipe, inv, structures, player)) return false;
  return consumeIngredients(inv, recipe.cost);
}
