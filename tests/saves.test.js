// Saves written by older versions of the game must keep loading, and broken ones must not break the game.
import assert from "node:assert/strict";
import { test } from "node:test";
import { freshSave, normaliseSave } from "../src/data/save.js";
import { UPGRADES } from "../src/game/economy.js";
import { STAT0, normaliseProgress } from "../src/progress/catalogue.js";
import { freshLooks, freshRecords, normaliseLooks, normaliseRecords } from "../src/workshop/store.js";

test("no save at all: the player starts with the red car and the black 4x4, no coins", () => {
  const save = normaliseSave(null);
  assert.equal(save.coins, 0);
  assert.deepEqual(save.cars, ["red", "jeep"]);
  assert.equal(save.car, "red");
  for (const upgrade of UPGRADES) assert.equal(save.up[upgrade.id], 0, upgrade.id);
  assert.deepEqual(Object.keys(freshSave().up).sort(), UPGRADES.map((u) => u.id).sort());
});

test("a save from the first version (coins and two upgrades only) keeps what it had and gains the rest", () => {
  const save = normaliseSave({ coins: 420, up: { repel: 2, magnet: 1 }, umb: 3 });
  assert.equal(save.coins, 420);
  assert.equal(save.umb, 3);
  assert.equal(save.up.repel, 2);
  assert.equal(save.up.magnet, 1);
  assert.equal(save.up.piggy, 0);
  assert.deepEqual(save.cars, ["red", "jeep"]);
});

test("a recent save comes back exactly as it was stored", () => {
  const stored = {
    coins: 1234,
    up: { horn: 1, repel: 3, wipers: 1, glass: 2, magnet: 3, piggy: 2 },
    umb: 5,
    cars: ["red", "jeep", "guzzi"],
    car: "guzzi",
    zone: 3,
    start: 2,
  };
  assert.deepEqual(normaliseSave(structuredClone(stored)), stored);
});

test("a corrupted save falls back to starting values instead of breaking the game", () => {
  for (const broken of ["nonsense", 7, [], { coins: "many", cars: "red", umb: null }]) {
    const save = normaliseSave(broken);
    assert.ok(Number.isFinite(save.coins));
    assert.ok(Number.isFinite(save.umb));
    assert.ok(Array.isArray(save.cars) && save.cars.length > 0);
  }
});

test("progress from before power-ups were counted rebuilds the count from shields and turbos", () => {
  const progress = normaliseProgress({ v: 1, s: { runs: 12, scudo: 4, turbo: 3 }, tr: { dist: 2 } });
  assert.equal(progress.s.runs, 12);
  assert.equal(progress.s.power, 7);
  assert.deepEqual(progress.tr, { dist: 2 });
  assert.deepEqual(progress.ds, { cur: 0, best: 0, last: "" });
  for (const stat of Object.keys(STAT0())) assert.ok(stat in progress.s, stat);
});

test("no progress stored: everything starts from zero", () => {
  const progress = normaliseProgress(null);
  assert.deepEqual(progress.s, STAT0());
  assert.equal(progress.day, null);
});

test("workshop saves keep purchases and gain item kinds added later", () => {
  assert.deepEqual(normaliseLooks(null), freshLooks());
  const looks = normaliseLooks({ own: { paint: ["def", "gold"] }, look: { red: { paint: "gold" } } });
  assert.deepEqual(looks.own.paint, ["def", "gold"]);
  assert.deepEqual(looks.own.helmet, ["def"]);
  assert.deepEqual(looks.look.red, { paint: "gold" });
  assert.equal(looks.helmet, "def");
  assert.deepEqual(normaliseRecords(null), freshRecords());
  assert.deepEqual(normaliseRecords({ top: [{ score: 9 }] }), { top: [{ score: 9 }], car: {}, zone: {}, diff: {} });
});

test("today's missions are kept when they all still exist, and picked afresh when one no longer does", () => {
  const day = (list) => ({ date: "2026-12-07", list, c: { dodged: 12 }, best: {}, swapped: false, all: false });
  const kept = normaliseProgress({ day: day([{ id: "dodge", tier: 0, done: false }]) });
  assert.equal(kept.day.c.dodged, 12);
  // a mission this version does not have, a tier it does not have, or a day that is not a day at all
  assert.equal(normaliseProgress({ day: day([{ id: "noSuchMission", tier: 0 }]) }).day, null);
  assert.equal(normaliseProgress({ day: day([{ id: "dodge", tier: 7 }]) }).day, null);
  assert.equal(normaliseProgress({ day: { date: "2026-12-07", list: "x" } }).day, null);
  assert.equal(normaliseProgress({ day: 5, tr: 3 }).day, null);
});

test("damaged records start empty instead of breaking the end of a run", () => {
  assert.deepEqual(normaliseRecords({ top: "x", car: null, zone: [], diff: 4 }), freshRecords());
  assert.deepEqual(normaliseRecords({ top: [null, { s: 5 }] }).top, [{ s: 5 }]);
});

test("upgrade levels, coins and umbrellas outside what the shop sells are brought back in range", () => {
  const save = normaliseSave({ coins: -5.5, umb: 99, up: { glass: 9, wipers: -2, repel: "x", magnet: 2, horn: 7 } });
  assert.deepEqual(save.up, { horn: 3, repel: 0, wipers: 0, glass: 2, magnet: 2, piggy: 0 });
  assert.equal(save.coins, 0);
  assert.equal(save.umb, 5);
  assert.equal(normaliseSave({ coins: 120, umb: 2 }).coins, 120);
});

test("a save from before the horn was sold in the shop has no horn: it has to be bought", () => {
  const save = normaliseSave({ coins: 900, up: { repel: 2, wipers: 1, glass: 1, magnet: 3, piggy: 1 } });
  assert.equal(save.up.horn, 0);
});
