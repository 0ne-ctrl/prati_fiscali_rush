// Coins paid at the end of a run, and the shop tables they depend on.
import assert from "node:assert/strict";
import { test } from "node:test";
import { MAGNET, PIGGY, REPEL, UPGRADES, WIPE, coinsEarned } from "../src/game/economy.js";

const plain = { coins: 0, meters: 0, piggyLevel: 0, vehicleBonus: 1, difficultyBonus: 1 };

test("a run pays the coins collected plus one coin every 50 metres", () => {
  assert.equal(coinsEarned({ ...plain, coins: 10, meters: 1000 }), 30);
  assert.equal(coinsEarned({ ...plain, coins: 0, meters: 49 }), 0);
  assert.equal(coinsEarned({ ...plain, coins: 0, meters: 50 }), 1);
});

test("piggy bank, vehicle and difficulty bonuses multiply", () => {
  assert.equal(coinsEarned({ ...plain, coins: 40, piggyLevel: 1 }), 50);
  assert.equal(coinsEarned({ ...plain, coins: 40, piggyLevel: 2 }), 60);
  assert.equal(coinsEarned({ ...plain, coins: 40, piggyLevel: 2, vehicleBonus: 1.25, difficultyBonus: 1.5 }), 113);
});

test("the result is always a whole number of coins", () => {
  assert.equal(coinsEarned({ ...plain, coins: 3, vehicleBonus: 1.25 }), 4); // 3.75 rounds up
  assert.ok(Number.isInteger(coinsEarned({ ...plain, coins: 7, meters: 333, piggyLevel: 1, difficultyBonus: 0.8 })));
});

test("every upgrade has a price for each level and a table long enough for its top level", () => {
  const tables = { repel: REPEL, wipers: WIPE, magnet: MAGNET, piggy: PIGGY };
  for (const upgrade of UPGRADES) {
    assert.ok(Array.isArray(upgrade.cost) && upgrade.cost.length > 0, upgrade.id);
    assert.ok(
      upgrade.cost.every((c, i) => c > 0 && (i === 0 || c > upgrade.cost[i - 1])),
      upgrade.id + " prices rise",
    );
    const table = tables[upgrade.id];
    if (table) assert.equal(table.length, upgrade.cost.length + 1, upgrade.id);
  }
});
