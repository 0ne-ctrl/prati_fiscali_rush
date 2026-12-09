// Coins paid at the end of a run, and the shop tables they depend on.
import assert from "node:assert/strict";
import { test } from "node:test";
import { MAGNET, PIGGY, REPEL, UPGRADES, WIPE, coinMultiplier, coinsEarned } from "../src/game/economy.js";
import { M_ALL, M_REWARD, missionReward } from "../src/progress/catalogue.js";

const plain = { coins: 0, meters: 0, piggyLevel: 0, vehicleBonus: 1, difficultyBonus: 1 };

test("a run pays the coins collected plus one coin every 50 metres", () => {
  assert.equal(coinsEarned({ ...plain, coins: 10, meters: 1000 }), 30);
  assert.equal(coinsEarned({ ...plain, coins: 0, meters: 49 }), 0);
  assert.equal(coinsEarned({ ...plain, coins: 0, meters: 50 }), 1);
});

test("piggy bank, vehicle and difficulty bonuses add up instead of multiplying", () => {
  assert.equal(coinsEarned({ ...plain, coins: 40, piggyLevel: 1 }), 50);
  assert.equal(coinsEarned({ ...plain, coins: 40, piggyLevel: 2 }), 60);
  // +50% +25% +50% = x2.25 (multiplied it was x2.81)
  assert.equal(coinsEarned({ ...plain, coins: 40, piggyLevel: 2, vehicleBonus: 1.25, difficultyBonus: 1.5 }), 90);
  // a malus takes away from the bonuses: +50% (piggy) -30% (relaxed) = x1.2
  assert.equal(coinsEarned({ ...plain, coins: 100, piggyLevel: 2, difficultyBonus: 0.7 }), 120);
});

test("the coin multiplier takes any list of bonus terms", () => {
  assert.equal(coinMultiplier([]), 1);
  assert.equal(coinMultiplier([1, 1, 1]), 1);
  assert.ok(Math.abs(coinMultiplier([1.5, 1.35, 1.3]) - 2.15) < 1e-9);
  assert.ok(Math.abs(coinMultiplier([1.25, 0.85, 0.7]) - 0.8) < 1e-9);
  assert.equal(coinMultiplier([0.2, 0.2]), 0.1, "never below x0.1");
  // extra terms (a future dare or fever bonus) plug in through bonuses
  assert.equal(coinsEarned({ ...plain, coins: 100, bonuses: [2] }), 200);
  assert.equal(coinsEarned({ ...plain, coins: 100, piggyLevel: 1, bonuses: [1.2, 1.3] }), 175);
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

test("the best vehicle, piggy bank and difficulty together pay well under the old x3.4", () => {
  assert.ok(coinMultiplier([PIGGY[PIGGY.length - 1], 1.35, 1.3]) < 2.5);
});

test("daily mission rewards grow with the longest run, up to three times", () => {
  assert.deepEqual(
    M_REWARD.map((r) => missionReward(r, 0)),
    M_REWARD,
  );
  assert.equal(missionReward(M_ALL, undefined), M_ALL);
  assert.equal(missionReward(80, 4000), 160);
  assert.equal(missionReward(80, 8000), 240);
  assert.equal(missionReward(80, 50000), 240, "capped at x3");
  for (const m of [0, 1234, 2500, 6100, 9000]) {
    const r = missionReward(20, m);
    assert.ok(r % 5 === 0 && r >= 20 && r <= 60, String(m));
  }
});
