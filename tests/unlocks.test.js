// "La città si sveglia": the unlock ladder. Each step is earned with a city challenge (or a daily mission), one step
// per run at most; the veteran check that gives players from before the ladder everything at once, the old saves of
// the ladder by runs, and the missions that must not ask for what is still closed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DARES } from "../src/data/dares.js";
import { UPGRADES } from "../src/game/economy.js";
import { STRINGS } from "../src/i18n/strings.js";
import { XMAS_STRINGS } from "../src/i18n/xmas-strings.js";
import { MISSIONS, TROPHIES } from "../src/progress/catalogue.js";
import { pickDailyMissions } from "../src/progress/daily.js";
import {
  FEATURE_IDS,
  LADDER,
  MAX_CREDIT,
  climb,
  goalReached,
  isVeteran,
  nextStep,
  normaliseUnlocks,
  openFeatures,
  stepsUntil,
} from "../src/progress/unlocks.js";

const step = (id) => LADDER.findIndex((s) => s.ids.includes(id));

test("every feature is on the ladder once, one or two to a step", () => {
  assert.equal(new Set(FEATURE_IDS).size, FEATURE_IDS.length);
  for (const s of LADDER) assert.ok(s.ids.length >= 1 && s.ids.length <= 2, s.ids.join());
});

test("the horn is not on the ladder: it is a shop upgrade", () => {
  assert.ok(!FEATURE_IDS.includes("horn"));
  assert.ok(UPGRADES.some((u) => u.id === "horn"));
  assert.equal(DARES.find((d) => d.id === "horn").owned, "horn", "no broken horn before one is bought");
});

test("the simple things come first, the complex ones after what they build on", () => {
  const before = (a, b) => assert.ok(step(a) < step(b), a + " before " + b);
  before("powers", "boss");
  before("pax", "quirky");
  before("combo", "coatto");
  before("powers", "vigile"); // he fines the turbo
  before("events", "cityEvents");
  before("combo", "bet"); // a bet goal is close calls
});

// what the run numbers of progress/progress.js can measure, and what each needs open to be possible
const GOAL_KEYS = ["m", "dodged", "coins", "streakMax", "nearMax", "corn", "zone", "score"];
test("every challenge is something the player can already do when it is asked", () => {
  for (let i = 0; i < LADDER.length; i++) {
    const g = LADDER[i].goal;
    assert.ok(GOAL_KEYS.includes(g.key), "step " + i + " key " + g.key);
    assert.ok(g.n > 0);
    if (g.key === "nearMax") assert.ok(i > step("combo"), "the combo is open before its challenge");
  }
  // the distances grow with the steps
  const ms = LADDER.filter((s) => s.goal.key === "m").map((s) => s.goal.n);
  for (let i = 1; i < ms.length; i++) assert.ok(ms[i] > ms[i - 1]);
  assert.equal(LADDER[0].goal.key, "m", "the first one is just driving");
  assert.ok(LADDER[0].goal.n <= 600, "and short");
});

test("every challenge has its words, in Italian and English (and the Christmas pandoro)", () => {
  for (const lang of ["it", "en"]) {
    for (const s of LADDER) assert.ok(STRINGS[lang]["g_" + s.goal.key]?.includes("{n}") || s.goal.key === "zone");
    assert.ok(XMAS_STRINGS[lang].g_corn.includes("pandor"));
  }
});

test("a brand-new player starts with the core only", () => {
  assert.equal(openFeatures(0).size, 0);
  assert.equal(openFeatures(0, true).size, FEATURE_IDS.length);
});

test("a challenge is won when the run's number reaches it", () => {
  const s = LADDER[1];
  assert.ok(!goalReached(s, { [s.goal.key]: s.goal.n - 1 }));
  assert.ok(goalReached(s, { [s.goal.key]: s.goal.n }));
  assert.ok(!goalReached(null, {}));
});

test("one step per run at most: the challenge first, a mission kept otherwise", () => {
  assert.deepEqual(climb({ steps: 0, met: false, credit: 0 }), { steps: 0, met: false, credit: 0 }, "nothing won");
  assert.deepEqual(climb({ steps: 0, met: true, credit: 0 }), { steps: 1, met: false, credit: 0 });
  assert.deepEqual(climb({ steps: 2, met: false, credit: 1 }), { steps: 3, met: false, credit: 0 }, "a mission");
  assert.deepEqual(climb({ steps: 2, met: true, credit: 2 }), { steps: 3, met: false, credit: 2 }, "missions kept");
  const top = climb({ steps: LADDER.length, met: true, credit: 3 });
  assert.equal(top.steps, LADDER.length);
  // a mission a run: the whole city in as many runs as there are steps, one or two things each time
  let st = { steps: 0, met: false, credit: 0 };
  for (let run = 1; run <= LADDER.length; run++) {
    const was = openFeatures(st.steps);
    st = climb({ ...st, credit: st.credit + 1 });
    const fresh = [...openFeatures(st.steps)].filter((id) => !was.has(id));
    assert.ok(fresh.length >= 1 && fresh.length <= 2, "run " + run + ": " + fresh.join());
  }
  assert.equal(openFeatures(st.steps).size, FEATURE_IDS.length);
});

test("how many challenges before a closed feature comes", () => {
  assert.equal(stepsUntil("powers", 0), 1);
  assert.equal(stepsUntil("powers", 1), 0, "open");
  assert.equal(stepsUntil("dares", 0), LADDER.length);
  assert.equal(stepsUntil("dares", 0, true), 0, "a veteran has it");
  assert.equal(stepsUntil("boss", 3), step("boss") - 3 + 1);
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
  const empty = { v: 2, vet: null, steps: 0, told: [], met: false, credit: 0, best: 0, base: { runs: 0, m: 0 } };
  assert.deepEqual(normaliseUnlocks(null), empty);
  assert.deepEqual(normaliseUnlocks("junk"), empty);
  const u = normaliseUnlocks({ v: 2, vet: true, steps: 99, told: ["nope", "powers"], credit: 9, best: 12, met: true });
  assert.equal(u.vet, true);
  assert.equal(u.steps, LADDER.length);
  assert.deepEqual(u.told, ["powers"]);
  assert.equal(u.credit, MAX_CREDIT);
  assert.equal(u.best, 12);
  assert.equal(u.met, true);
  assert.equal(normaliseUnlocks({ v: 2, steps: -2 }).steps, 0);
});

test("a save from the ladder by runs loses only the horn's step", () => {
  // old ladder: powers, horn, combo+wash, pax...
  assert.equal(normaliseUnlocks({ vet: false, steps: 0 }).steps, 0);
  assert.equal(normaliseUnlocks({ vet: false, steps: 1 }).steps, 1, "the shield and the turbo");
  const old = normaliseUnlocks({ vet: false, steps: 4, told: ["powers", "horn", "combo", "wash", "pax"] });
  assert.equal(old.steps, 3);
  assert.deepEqual([...openFeatures(old.steps)], ["powers", "combo", "wash", "pax"]);
  assert.deepEqual(old.told, ["powers", "combo", "wash", "pax"]);
  assert.equal(normaliseUnlocks({ vet: false, steps: 12 }).steps, LADDER.length, "all of it");
  assert.equal(old.credit, 0);
  assert.equal(old.met, false);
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
  assert.equal(U.stepsLeft("dares"), 0);
  stats.runs++;
  assert.deepEqual(U.refreshUnlocks(), [], "no news for a veteran");
  assert.equal(U.comingNext(), null);
});

test("a brand-new player: the core only, then a step for each challenge won, one per run", async () => {
  const U = await fresh("new");
  const stats = { runs: 0, m: 0 };
  U.initUnlocks({ stats: () => stats, history: () => history(stats) });
  assert.ok(!U.unlocked("powers") && !U.unlocked("boss") && !U.unlocked("dares"));
  assert.equal(U.stepsLeft("powers"), 1);
  const g = U.cityGoal();
  assert.deepEqual([g.key, g.n, g.best, g.met], ["m", LADDER[0].goal.n, 0, false]);
  // a run that does not get there: nothing opens, its best is kept for the bar
  assert.equal(U.cityGoalCheck({ m: 300 }), false);
  assert.equal(U.cityGoal().best, 300);
  assert.deepEqual(U.refreshUnlocks(), []);
  // a run that gets there: won once, opens at game over
  assert.equal(U.cityGoalCheck({ m: 520 }), true);
  assert.equal(U.cityGoalCheck({ m: 900 }), false, "told once");
  assert.ok(U.cityGoal().met);
  assert.ok(!U.unlocked("powers"), "not in the middle of a run");
  assert.deepEqual(U.refreshUnlocks(), ["powers"]);
  assert.deepEqual(U.takeNews(), ["powers"]);
  assert.deepEqual(U.takeNews(), [], "told once");
  assert.equal(U.cityGoal().key, LADDER[1].goal.key, "the next challenge");
  assert.equal(U.cityGoal().best, 0, "from zero");
  // daily missions: each counts as a challenge, one step per run, the rest kept
  U.cityMissionDone();
  U.cityMissionDone();
  U.cityGoalCheck({ [LADDER[1].goal.key]: 999 });
  assert.deepEqual(U.refreshUnlocks(), ["combo", "wash"], "the challenge");
  assert.equal(U.cityGoal().credit, 2);
  assert.deepEqual(U.refreshUnlocks(), ["pax"], "a mission");
  assert.deepEqual(U.refreshUnlocks(), ["powerups"], "the other one");
  assert.deepEqual(U.refreshUnlocks(), [], "nothing left");
  U.debugUnlockAll(true);
  assert.ok(U.allUnlocked());
  assert.equal(U.cityGoal(), null);
  U.debugResetUnlocks();
  assert.ok(!U.unlocked("powers"), "the debug menu's restart");
  U.debugNextStep();
  assert.ok(U.unlocked("powers"));
  assert.deepEqual(U.refreshUnlocks(), ["powers"], "announced at the next game over");
});
