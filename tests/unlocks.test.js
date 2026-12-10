// "La città si sveglia": the unlock ladder. What opens when, one step per run at most, the veteran check that gives
// players from before the ladder everything at once, and the missions that must not ask for what is still closed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DARES } from "../src/data/dares.js";
import { STRINGS } from "../src/i18n/strings.js";
import { MISSIONS, TROPHIES } from "../src/progress/catalogue.js";
import { pickDailyMissions } from "../src/progress/daily.js";
import {
  FEATURE_IDS,
  LADDER,
  climb,
  dueSteps,
  isVeteran,
  nextStep,
  normaliseUnlocks,
  openFeatures,
  runsUntil,
  stepReached,
} from "../src/progress/unlocks.js";

const step = (id) => LADDER.findIndex((s) => s.ids.includes(id));

test("every feature is on the ladder once, one or two to a step", () => {
  assert.equal(new Set(FEATURE_IDS).size, FEATURE_IDS.length);
  for (const s of LADDER) assert.ok(s.ids.length >= 1 && s.ids.length <= 2, s.ids.join());
});

test("the steps come in order: more runs and more metres each time, all within the first 15 runs", () => {
  for (let i = 1; i < LADDER.length; i++) {
    assert.ok(LADDER[i].runs > LADDER[i - 1].runs, "runs " + i);
    assert.ok(LADDER[i].m > LADDER[i - 1].m, "metres " + i);
  }
  assert.ok(LADDER[LADDER.length - 1].runs <= 15);
});

test("the simple things come first, the complex ones after what they build on", () => {
  const before = (a, b) => assert.ok(step(a) < step(b), a + " before " + b);
  before("powers", "boss");
  before("pax", "quirky");
  before("combo", "coatto");
  before("horn", "vigile"); // he fines the horn
  before("horn", "gull"); // the horn scares it off
  before("horn", "dares"); // the broken horn dare
  before("powers", "vigile"); // and the turbo
  before("events", "cityEvents");
  before("combo", "bet"); // a bet goal is close calls
});

test("a brand-new player starts with the core only", () => {
  assert.equal(dueSteps({ runs: 0, m: 0 }), 0);
  assert.equal(openFeatures(0).size, 0);
  assert.equal(openFeatures(0, true).size, FEATURE_IDS.length);
});

test("a step is due after its runs or its metres, whichever comes first", () => {
  const s = LADDER[3];
  assert.ok(!stepReached(s, { runs: s.runs - 1, m: s.m - 1 }));
  assert.ok(stepReached(s, { runs: s.runs, m: 0 }));
  assert.ok(stepReached(s, { runs: 0, m: s.m }));
  assert.equal(dueSteps({ runs: 1, m: 0 }), 1);
  assert.equal(dueSteps({ runs: 99, m: 0 }), LADDER.length);
});

test("one step per run at most, however long the run", () => {
  assert.equal(climb(0, { runs: 1, m: 50000 }), 1);
  assert.equal(climb(1, { runs: 2, m: 50000 }), 2);
  assert.equal(climb(3, { runs: 3, m: 0 }), 3, "nothing due: nothing opens");
  assert.equal(climb(LADDER.length, { runs: 99, m: 99999 }), LADDER.length);
  // playing run after run, short ones: every feature has opened by the last step's runs
  let steps = 0;
  for (let runs = 1; runs <= LADDER[LADDER.length - 1].runs; runs++) {
    const was = openFeatures(steps);
    steps = climb(steps, { runs, m: runs * 400 });
    const fresh = [...openFeatures(steps)].filter((id) => !was.has(id));
    assert.ok(fresh.length <= 2, "run " + runs + ": " + fresh.join());
  }
  assert.equal(openFeatures(steps).size, FEATURE_IDS.length);
});

test("when a closed feature comes, at the latest", () => {
  assert.equal(runsUntil("powers", 0, { runs: 0, m: 0 }), 1);
  assert.equal(runsUntil("powers", 1, { runs: 1, m: 0 }), 0, "open");
  assert.equal(runsUntil("dares", 0, { runs: 0, m: 0 }), LADDER[step("dares")].runs);
  assert.equal(runsUntil("dares", 0, { runs: 0, m: 0 }, true), 0, "a veteran has it");
  // due by distance already: one step per run is all that holds it back
  assert.equal(runsUntil("boss", 6, { runs: 6, m: 99999 }), step("boss") - 6 + 1);
  assert.equal(nextStep(0), LADDER[0]);
  assert.equal(nextStep(LADDER.length), null);
  assert.equal(nextStep(0, true), null);
});

test("a save from before the ladder with some history counts as a veteran", () => {
  const fresh = { runs: 0, m: 0, best: 0, trophies: 0, missions: 0, zone: 0, upgrades: 0, cars: 2 };
  assert.equal(isVeteran(fresh), false);
  assert.equal(isVeteran({ ...fresh, runs: 1, m: 600, best: 700 }), false, "one short run: on the ladder");
  for (const [k, v] of Object.entries({
    runs: 40,
    m: 60000,
    best: 9000,
    trophies: 12,
    missions: 30,
    zone: 2,
    upgrades: 5,
    cars: 4,
  }))
    assert.equal(isVeteran({ ...fresh, [k]: v }), true, k);
  assert.equal(isVeteran({}), false, "nothing known");
});

test("the stored ladder is made whole and cleaned", () => {
  assert.deepEqual(normaliseUnlocks(null), { vet: null, steps: 0, told: [], base: { runs: 0, m: 0 } });
  assert.deepEqual(normaliseUnlocks("junk"), normaliseUnlocks(null));
  const u = normaliseUnlocks({ vet: true, steps: 99, told: ["horn", "nope", "powers"], base: { runs: 3, m: "x" } });
  assert.equal(u.vet, true);
  assert.equal(u.steps, LADDER.length);
  assert.deepEqual(u.told, ["powers", "horn"]);
  assert.deepEqual(u.base, { runs: 3, m: 0 });
  assert.equal(normaliseUnlocks({ steps: -2 }).steps, 0);
});

test("missions, trophies and dares only name features on the ladder", () => {
  for (const x of [...MISSIONS, ...TROPHIES, ...DARES])
    if (x.need) assert.ok(FEATURE_IDS.includes(x.need), x.id + " needs " + x.need);
});

test("the daily missions never ask for something still closed", () => {
  for (let steps = 0; steps <= LADDER.length; steps++) {
    const open = openFeatures(steps);
    for (let d = 1; d <= 28; d++) {
      const date = "2027-02-" + String(d).padStart(2, "0");
      const list = pickDailyMissions(date, 2, [], (id) => open.has(id));
      assert.equal(list.length, 3);
      for (const it of list) {
        const m = MISSIONS.find((x) => x.id === it.id);
        assert.ok(!m.need || open.has(m.need), steps + " " + date + " " + m.id);
      }
    }
  }
  // with everything open, the same missions as before the ladder (the same for everyone on a date)
  assert.deepEqual(
    pickDailyMissions("2026-12-09", 2, [], () => true),
    pickDailyMissions("2026-12-09", 2),
  );
});

test("every feature has its name, in Italian and English", () => {
  for (const lang of ["it", "en"]) for (const id of FEATURE_IDS) assert.ok(STRINGS[lang]["ul_" + id], lang + " " + id);
});

// the game's side, with no localStorage (as in a private window): each test loads its own copy of the module
const fresh = (tag) => import("../src/progress/unlocks.js?" + tag);
const history = (h) => ({ runs: 0, m: 0, best: 0, trophies: 0, missions: 0, zone: 0, upgrades: 0, cars: 2, ...h });

test("an advanced save from before the ladder: everything open at once, nothing announced", async () => {
  const U = await fresh("veteran");
  const stats = { runs: 230, m: 410000 };
  U.initUnlocks({
    stats: () => stats,
    history: () => history({ ...stats, best: 15000, trophies: 40, zone: 3, upgrades: 12, cars: 6 }),
  });
  for (const id of U.FEATURE_IDS) assert.ok(U.unlocked(id), id);
  assert.ok(U.allUnlocked());
  assert.equal(U.runsLeft("dares"), 0);
  stats.runs++;
  assert.deepEqual(U.refreshUnlocks(), [], "no news for a veteran");
  assert.equal(U.comingNext(), null);
});

test("a save with a run or two: the steps those are worth, unannounced, then the ladder", async () => {
  const U = await fresh("beginner");
  const stats = { runs: 2, m: 1500 };
  U.initUnlocks({ stats: () => stats, history: () => history(stats) });
  assert.ok(U.unlocked("powers") && U.unlocked("horn") && !U.unlocked("combo"));
  assert.deepEqual(U.refreshUnlocks(), [], "nothing new without another run");
  stats.runs = 3;
  assert.deepEqual(U.refreshUnlocks(), ["combo", "wash"]);
  assert.deepEqual(U.takeNews(), ["combo", "wash"]);
  assert.deepEqual(U.takeNews(), [], "told once");
  assert.deepEqual(U.refreshUnlocks(), [], "and announced once");
});

test("a brand-new player: the core only, then one step per run", async () => {
  const U = await fresh("new");
  const stats = { runs: 0, m: 0 };
  U.initUnlocks({ stats: () => stats, history: () => history(stats) });
  assert.ok(!U.unlocked("powers") && !U.unlocked("boss") && !U.unlocked("dares"));
  assert.equal(U.runsLeft("powers"), 1);
  Object.assign(stats, { runs: 1, m: 6000 }); // a long first run
  assert.deepEqual(U.refreshUnlocks(), ["powers"]);
  assert.ok(!U.unlocked("horn"));
  U.debugUnlockAll(true);
  assert.ok(U.allUnlocked());
  U.debugResetUnlocks();
  assert.ok(!U.unlocked("powers"), "the debug menu's restart");
  U.debugNextStep();
  assert.ok(U.unlocked("powers"));
  assert.deepEqual(U.refreshUnlocks(), ["powers"], "announced at the next game over");
});
