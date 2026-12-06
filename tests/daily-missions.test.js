// The three daily missions: the same for everyone on a date, one per tier, never two of a kind.
import assert from "node:assert/strict";
import { test } from "node:test";
import { MISSIONS, M_REWARD } from "../src/progress/catalogue.js";
import { pickDailyMissions } from "../src/progress/daily.js";

const missionOf = (item) => MISSIONS.find((m) => m.id === item.id);

/** Every date of 2026 and 2027 as "YYYY-MM-DD". */
function* dates() {
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1); t += 86400000)
    yield new Date(t).toISOString().slice(0, 10);
}

test("the same date always gives the same missions", () => {
  assert.deepEqual(pickDailyMissions("2026-12-06", 2), pickDailyMissions("2026-12-06", 2));
  assert.notDeepEqual(
    [...dates()].slice(0, 30).map((d) => pickDailyMissions(d, 0)[0].id),
    Array(30).fill(pickDailyMissions("2026-01-01", 0)[0].id),
    "missions change from day to day",
  );
});

test("three missions, one per tier, each with a target and a reward", () => {
  for (const date of dates()) {
    const list = pickDailyMissions(date, 3);
    assert.deepEqual(
      list.map((item) => item.tier),
      [0, 1, 2],
      date,
    );
    for (const item of list) {
      assert.equal(item.done, false);
      assert.ok(missionOf(item).n[item.tier] > 0 && M_REWARD[item.tier] > 0, date);
    }
  }
});

test("never two missions that measure the same thing on one day", () => {
  for (const date of dates()) {
    const keys = pickDailyMissions(date, 3).map((item) => missionOf(item).key);
    assert.equal(new Set(keys).size, 3, `${date}: ${keys}`);
  }
});

test("zone missions are only offered once a zone beyond home is unlocked, and name a zone the player has", () => {
  for (const date of dates()) {
    assert.ok(
      pickDailyMissions(date, 0).every((item) => !missionOf(item).zone),
      date,
    );
    for (const item of pickDailyMissions(date, 2)) {
      if (missionOf(item).zone) assert.ok(item.z >= 1 && item.z <= 2, date);
      else assert.equal(item.z, undefined);
    }
  }
});

test("missions listed in `avoid` are left out", () => {
  for (const date of [...dates()].slice(0, 60)) {
    const first = pickDailyMissions(date, 1).map((item) => item.id);
    const second = pickDailyMissions(date, 1, first).map((item) => item.id);
    assert.ok(
      second.every((id) => !first.includes(id)),
      date,
    );
  }
});
