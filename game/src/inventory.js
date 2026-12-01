// Cinderfen - the hotbar: eight slots, one small stack each, counted by item.
import { HOTBAR_ORDER } from './config.js';

// Every item has a home slot it always returns to, so "3" is always Ironpine.
function homeSlot(itemId) {
  return HOTBAR_ORDER.indexOf(itemId);
}

export function createInventory() {
  return {
    slots: new Array(8).fill(null).map(() => ({ itemId: null, count: 0 })),
    selected: 0,
  };
}

export function getSelectedItem(inv) {
  return inv.slots[inv.selected];
}

function indexOfItem(inv, itemId) {
  return inv.slots.findIndex((slot) => slot.itemId === itemId);
}

// Stack onto the item's own slot. Returns what did not fit.
export function addItem(inv, itemId, amount) {
  const index = homeSlot(itemId);
  if (index < 0) return amount;
  const slot = inv.slots[index];
  slot.itemId = itemId;
  slot.count += amount;
  return 0;
}

export function removeItem(inv, itemId, amount) {
  const index = indexOfItem(inv, itemId);
  if (index === -1) return false;
  const slot = inv.slots[index];
  if (slot.count < amount) return false;
  slot.count -= amount;
  if (slot.count === 0) slot.itemId = null;
  return true;
}

export function countItem(inv, itemId) {
  const index = indexOfItem(inv, itemId);
  return index === -1 ? 0 : inv.slots[index].count;
}

export function hasIngredients(inv, cost) {
  return Object.entries(cost).every(([itemId, amount]) => countItem(inv, itemId) >= amount);
}

export function consumeIngredients(inv, cost) {
  if (!hasIngredients(inv, cost)) return false;
  for (const [itemId, amount] of Object.entries(cost)) removeItem(inv, itemId, amount);
  return true;
}
