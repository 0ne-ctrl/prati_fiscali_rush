// The player's save: coins, shop upgrades, umbrellas, vehicles owned and the zones reached. Kept in localStorage
// under KEYS.save and written back after every change with storeSave().
import { KEYS, readJson, writeJson } from "../core/storage.js";
import { UMB_MAX, UPGRADES } from "../game/economy.js";

const noUpgrades = () => ({ horn: 0, repel: 0, wipers: 0, glass: 0, magnet: 0, piggy: 0 });

/**
 * A brand-new save.
 *  coins  the wallet
 *  up     level of each shop upgrade (see game/economy.js)
 *  umb    umbrellas in stock (one is used at the start of each run)
 *  cars   ids of the vehicles owned; car is the one in use (see vehicles/vehicles.js)
 *  zone   the furthest zone reached (unlocked as a starting point); start is the one chosen on the home screen
 */
export const freshSave = () => ({
  coins: 0,
  up: noUpgrades(),
  umb: 0,
  cars: ["red", "jeep"],
  car: "red",
  zone: 0,
  start: 0,
});

/**
 * Turns whatever was stored into a usable save. Saves written by older versions of the game lack the newer
 * fields (no zones, fewer upgrades): what is missing gets its starting value and everything else is kept as it
 * is. Values that cannot be right (a hand-edited or corrupted save) fall back to the starting value too.
 */
export function normaliseSave(stored) {
  // (zone and start are left out when the stored save has none: an old save is written back as it was read)
  const result = { coins: 0, up: noUpgrades(), umb: 0, cars: ["red", "jeep"], car: "red" };
  if (!stored || typeof stored !== "object") return result;
  Object.assign(result, stored);
  result.up = Object.assign(noUpgrades(), stored.up);
  // every upgrade at a level the shop has (a level beyond the last one would have no price and no effect)
  for (const u of UPGRADES) {
    const level = Math.floor(Number(result.up[u.id]));
    result.up[u.id] = Number.isFinite(level) ? Math.min(Math.max(level, 0), u.cost.length) : 0;
  }
  result.coins = Number.isFinite(result.coins) ? Math.max(0, Math.floor(result.coins)) : 0;
  result.umb = Number.isFinite(result.umb) ? Math.min(Math.max(Math.floor(result.umb), 0), UMB_MAX) : 0;
  if (!Array.isArray(result.cars) || !result.cars.length) result.cars = ["red", "jeep"];
  return result;
}

export const save = normaliseSave(readJson(KEYS.save));

export const storeSave = () => writeJson(KEYS.save, save);

/** Whether the horn button has been bought in the shop (powerups/horn.js). */
export const hornOwned = () => save.up.horn > 0;
