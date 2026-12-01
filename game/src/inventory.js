import { ITEM_DEFS, HOTBAR_ORDER } from './config.js';

export function createInventory() {
  const counts = {};
  for (const id of HOTBAR_ORDER) counts[id] = 0;
  counts.spear = 1;
  counts.timber = 4;
  counts.flint = 2;
  counts.berries = 3;
  return {
    counts,
    selectedIndex: 0,
  };
}

export function getSelectedItem(inv) {
  return HOTBAR_ORDER[inv.selectedIndex] || 'spear';
}

export function addItem(inv, itemId, amount = 1) {
  const def = ITEM_DEFS[itemId];
  if (!def) return 0;
  const before = inv.counts[itemId] || 0;
  const after = Math.min(def.maxStack, before + amount);
  inv.counts[itemId] = after;
  return after - before;
}

export function hasIngredients(inv, cost) {
  for (const [id, qty] of Object.entries(cost)) {
    if ((inv.counts[id] || 0) < qty) return false;
  }
  return true;
}

export function consumeIngredients(inv, cost) {
  if (!hasIngredients(inv, cost)) return false;
  for (const [id, qty] of Object.entries(cost)) {
    inv.counts[id] = (inv.counts[id] || 0) - qty;
  }
  return true;
}
