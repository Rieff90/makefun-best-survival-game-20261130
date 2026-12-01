import { hasIngredients, consumeIngredients, addItem } from './inventory.js';
import { isNearActiveHearth } from './building.js';

export const RECIPES = [
  {
    id: 'hearthfire',
    name: 'Hearthfire',
    note: 'Warmth + wards Stalkers',
    cost: { timber: 4, flint: 2 },
    kind: 'build',
    structure: 'hearthfire',
    needsFire: false,
  },
  {
    id: 'palisade',
    name: 'Timber Palisade',
    note: 'Blocks beasts + spikes',
    cost: { timber: 3 },
    kind: 'item',
    output: 'palisade',
    qty: 2,
    needsFire: false,
  },
  {
    id: 'brazier',
    name: 'Flint Brazier',
    note: 'Perimeter night light',
    cost: { timber: 2, flint: 3 },
    kind: 'build',
    structure: 'brazier',
    needsFire: false,
  },
  {
    id: 'shelter',
    name: 'Tarp Lean-To',
    note: 'Shields rain & cold',
    cost: { timber: 5, flint: 2 },
    kind: 'build',
    structure: 'shelter',
    needsFire: false,
  },
  {
    id: 'torch',
    name: 'Pitch Torch',
    note: 'Portable light & heat',
    cost: { timber: 2, flint: 1 },
    kind: 'item',
    output: 'torch',
    qty: 1,
    needsFire: false,
  },
  {
    id: 'roast_meat',
    name: 'Roast Meat',
    note: '+46 Hunger, +26 HP',
    cost: { raw_meat: 1 },
    kind: 'item',
    output: 'roast_meat',
    qty: 1,
    needsFire: true,
  },
];

export function canCraftRecipe(recipe, inv, structures, player) {
  if (!hasIngredients(inv, recipe.cost)) return false;
  if (recipe.needsFire && !isNearActiveHearth(structures, player.x, player.y, 145)) return false;
  return true;
}

export function craftRecipe(recipe, inv, structures, player) {
  if (!canCraftRecipe(recipe, inv, structures, player)) return { ok: false, reason: 'Missing items or fire' };
  if (recipe.kind === 'build') {
    player.pendingBuild = recipe.structure;
    player.pendingRecipe = recipe;
    return { ok: true, mode: 'place', structure: recipe.structure };
  }
  consumeIngredients(inv, recipe.cost);
  addItem(inv, recipe.output, recipe.qty || 1);
  return { ok: true, mode: 'crafted', output: recipe.output, qty: recipe.qty || 1 };
}
